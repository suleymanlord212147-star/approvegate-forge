/**
 * ApproveGate Business Governance & Contract Policy Engine
 * Evaluates business requests (Finance, Legal, HR, Procurement, Marketing) across 6 governance controls.
 */

const LEGAL_RED_FLAGS = [
  'auto-renewal',
  'auto renewal',
  'indemnity',
  'unlimited liability',
  'exclusivity',
  'penalty',
  'lock-in',
  'termination fee',
  'unilateral',
  'gdpr gap',
];

const COMPLIANCE_DOCS = ['nda', 'msa', 'dpa', 'soc2', 'w-9', 'quote', 'invoice', 'sow', 'budget', 'roi'];

const DEPT_KEYWORDS = {
  Finance: ['budget', 'invoice', 'spend', 'procurement', 'expense', 'po ', 'forecast', 'tax'],
  Legal: ['contract', 'nda', 'msa', 'dpa', 'gdpr', 'privacy', 'terms', 'counsel', 'legal'],
  HR: ['hiring', 'headcount', 'offer', 'onboarding', 'payroll', 'benefits', 'contractor', 'hr'],
  Marketing: ['campaign', 'sponsorship', 'event', 'ad spend', 'media', 'agency', 'brand'],
  Procurement: ['vendor', 'saas', 'license', 'renewal', 'subscription', 'supplier'],
};

export function adfToPlainText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(adfToPlainText).join(' ');
  let text = typeof node.text === 'string' ? node.text : '';
  if (Array.isArray(node.content)) {
    const child = node.content.map(adfToPlainText).join(' ');
    text += (text ? ' ' : '') + child;
  }
  return text.replace(/\s+/g, ' ').trim();
}

export function extractBudgetUsd(text) {
  const src = String(text || '');
  // Match $42,500 or $18k or USD 15000
  const kMatch = src.match(/\$\s*(\d+(?:\.\d+)?)\s*k\b/i);
  if (kMatch) return Math.round(parseFloat(kMatch[1]) * 1000);

  const dollarMatch = src.match(/\$\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/);
  if (dollarMatch) return parseInt(dollarMatch[1].replace(/,/g, ''), 10);

  const usdMatch = src.match(/\bUSD\s*(\d{1,3}(?:,\d{3})+|\d+)/i);
  if (usdMatch) return parseInt(usdMatch[1].replace(/,/g, ''), 10);

  return 0;
}

function detectDepartment(text) {
  const lower = String(text || '').toLowerCase();
  for (const [dept, kws] of Object.entries(DEPT_KEYWORDS)) {
    if (kws.some((kw) => lower.includes(kw))) return dept;
  }
  return 'Operations';
}

export function evaluateBusinessRequest(issue) {
  const fields = issue?.fields || {};
  const key = issue?.key || 'BIZ-0';
  const summary = fields.summary || 'Untitled Business Request';
  const statusName = fields.status?.name || 'Open';
  const priorityName = fields.priority?.name || 'Medium';
  const assigneeName = fields.assignee?.displayName || null;
  const projectKey = fields.project?.key || key.split('-')[0];
  const labels = Array.isArray(fields.labels) ? fields.labels : [];

  const descText = adfToPlainText(fields.description);
  const comments = Array.isArray(fields.comment?.comments) ? fields.comment.comments : [];
  const commentsText = comments.map((c) => adfToPlainText(c.body)).join(' ');
  const combined = `${summary} ${descText} ${commentsText}`;
  const combinedLower = combined.toLowerCase();

  const budgetUsd = extractBudgetUsd(combined);
  const department = detectDepartment(combined);
  const redFlags = [...new Set(LEGAL_RED_FLAGS.filter((rf) => combinedLower.includes(rf)))];
  const matchedDocs = [...new Set(COMPLIANCE_DOCS.filter((d) => combinedLower.includes(d)))];

  const hasFinanceStamp =
    labels.includes('approvegate-finance-ok') || combinedLower.includes('[approvegate: finance approved]');
  const hasLegalStamp =
    labels.includes('approvegate-legal-ok') || combinedLower.includes('[approvegate: legal cleared]');
  const hasRevisionHold =
    labels.includes('approvegate-revision-hold') || combinedLower.includes('[approvegate: revision requested]');

  const gates = [];
  const requiredSignOffs = [];

  // 1. Budget Tier & Spend Control (25 pts)
  let budgetTier = 'FAST_TRACK';
  let budgetPoints = 25;
  if (budgetUsd > 25000) {
    budgetTier = 'EXEC_GATE';
    budgetPoints = hasFinanceStamp ? 25 : 10;
    if (!hasFinanceStamp) requiredSignOffs.push('CFO / Finance Director sign-off (> $25,000)');
  } else if (budgetUsd >= 5000) {
    budgetTier = 'FINANCE_REVIEW';
    budgetPoints = hasFinanceStamp ? 25 : 15;
    if (!hasFinanceStamp) requiredSignOffs.push('Finance Manager sign-off ($5,000–$25,000)');
  }
  gates.push({
    id: 'budget',
    label: 'Budget Threshold & Spend Tier',
    passed: budgetPoints === 25,
    points: budgetPoints,
    maxPoints: 25,
    detail:
      budgetUsd > 0
        ? `$${budgetUsd.toLocaleString()} USD (${budgetTier.replace('_', ' ')})`
        : 'No spend amount specified — treated as non-spend / Fast Track',
  });

  // 2. Legal Red-Flag Clause Scan (25 pts)
  const noRedFlags = redFlags.length === 0 || hasLegalStamp;
  const legalPoints = noRedFlags ? 25 : 0;
  if (!noRedFlags) {
    requiredSignOffs.push(`Legal review for clause(s): ${redFlags.slice(0, 3).join(', ')}`);
  }
  gates.push({
    id: 'legal',
    label: 'Legal Clause & Liability Scan',
    passed: noRedFlags,
    points: legalPoints,
    maxPoints: 25,
    detail:
      redFlags.length === 0
        ? '0 high-risk legal clauses detected'
        : hasLegalStamp
        ? `Cleared by Legal (${redFlags.join(', ')})`
        : `Flagged clause(s): ${redFlags.join(', ')}`,
  });

  // 3. Compliance & Vendor Artifacts (20 pts)
  const docPoints = matchedDocs.length >= 2 ? 20 : matchedDocs.length === 1 ? 10 : 0;
  if (docPoints < 20) {
    requiredSignOffs.push('Attach or reference vendor quote / NDA / MSA / budget justification');
  }
  gates.push({
    id: 'docs',
    label: 'Contract & Compliance Artifacts',
    passed: docPoints === 20,
    points: docPoints,
    maxPoints: 20,
    detail:
      matchedDocs.length > 0
        ? `Referenced: ${matchedDocs.map((d) => d.toUpperCase()).join(', ')}`
        : 'Missing NDA / MSA / Quote / Budget justification',
  });

  // 4. Business Owner Accountability (15 pts)
  const hasOwner = Boolean(fields.assignee?.accountId || assigneeName);
  if (!hasOwner) {
    requiredSignOffs.push('Assign a Business Owner accountable for this request');
  }
  gates.push({
    id: 'owner',
    label: 'Business Owner Accountability',
    passed: hasOwner,
    points: hasOwner ? 15 : 0,
    maxPoints: 15,
    detail: hasOwner ? `Owner: ${assigneeName} (${department})` : `Unassigned (${department} request)`,
  });

  // 5. Stakeholder Sign-Off & Audit Trail (15 pts)
  const signoffPoints = hasRevisionHold ? 0 : hasFinanceStamp || hasLegalStamp ? 15 : 5;
  gates.push({
    id: 'signoff',
    label: 'Stakeholder Sign-Off Trail',
    passed: signoffPoints === 15,
    points: signoffPoints,
    maxPoints: 15,
    detail: hasRevisionHold
      ? 'Revision requested — pending resubmission'
      : hasFinanceStamp && hasLegalStamp
      ? 'Finance Approved + Legal Cleared'
      : hasFinanceStamp
      ? 'Finance Approved stamp recorded'
      : hasLegalStamp
      ? 'Legal Cleared stamp recorded'
      : 'Awaiting explicit Finance/Legal approval stamp',
  });

  const score = gates.reduce((s, g) => s + g.points, 0);

  let tier = 'FAST_TRACK';
  if (hasRevisionHold || redFlags.length > 0 && !hasLegalStamp || budgetUsd > 25000 && !hasFinanceStamp) {
    tier = 'EXEC_LEGAL_GATE';
  } else if ((budgetUsd >= 5000 && !hasFinanceStamp) || score < 80) {
    tier = 'FINANCE_REVIEW';
  }

  return {
    key,
    summary,
    projectKey,
    statusName,
    priorityName,
    department,
    budgetUsd,
    budgetTier,
    assigneeName: assigneeName || 'Unassigned',
    redFlags,
    matchedDocs,
    hasFinanceStamp,
    hasLegalStamp,
    hasRevisionHold,
    score,
    tier,
    gates,
    requiredSignOffs,
    evaluatedAt: new Date().toISOString(),
  };
}

export function buildDecisionStampAdf(evaluation, decision, note = '') {
  const stampMap = {
    FINANCE_APPROVED: '[ApproveGate: Finance Approved]',
    LEGAL_CLEARED: '[ApproveGate: Legal Cleared]',
    REVISION_REQUESTED: '[ApproveGate: Revision Requested]',
  };
  const header = stampMap[decision] || '[ApproveGate: Governance Audit]';

  const bullets = evaluation.gates.map((g) => ({
    type: 'listItem',
    content: [
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: `${g.passed ? '[PASS]' : '[HOLD]'} ${g.label} (${g.points}/${g.maxPoints}): `,
            marks: [{ type: 'strong' }],
          },
          { type: 'text', text: g.detail },
        ],
      },
    ],
  }));

  const content = [
    {
      type: 'heading',
      attrs: { level: 3 },
      content: [
        {
          type: 'text',
          text: `${header} — Score ${evaluation.score}/100 | Dept: ${evaluation.department} | Spend: $${evaluation.budgetUsd.toLocaleString()}`,
        },
      ],
    },
    {
      type: 'bulletList',
      content: bullets,
    },
  ];

  if (note) {
    content.push({
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Reviewer Note: ', marks: [{ type: 'strong' }] },
        { type: 'text', text: note },
      ],
    });
  }

  return {
    body: {
      type: 'doc',
      version: 1,
      content,
    },
  };
}
