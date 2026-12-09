import {
  evaluateBusinessIssue,
  getBusinessPortfolio,
  recordApprovalStamp,
} from './lib/businessService';

export async function reviewRequestAction(payload) {
  const issueKey = payload?.issueKey || payload?.context?.jira?.issueKey;
  if (!issueKey) {
    return { error: 'Please provide a Jira issueKey (for example, BIZ-1).' };
  }
  return evaluateBusinessIssue(String(issueKey).trim().toUpperCase());
}

export async function auditSpendPortfolioAction(payload) {
  const projectKey = payload?.projectKey
    ? String(payload.projectKey).trim().toUpperCase()
    : '';
  const portfolio = await getBusinessPortfolio(projectKey);
  return {
    projectKey: portfolio.projectKey,
    stats: portfolio.stats,
    execGateItems: portfolio.evaluations
      .filter((e) => e.tier === 'EXEC_LEGAL_GATE')
      .slice(0, 10)
      .map((e) => ({
        key: e.key,
        department: e.department,
        budgetUsd: e.budgetUsd,
        summary: e.summary,
        redFlags: e.redFlags,
        requiredSignOffs: e.requiredSignOffs,
      })),
    financeReviewItems: portfolio.evaluations
      .filter((e) => e.tier === 'FINANCE_REVIEW')
      .slice(0, 10)
      .map((e) => ({
        key: e.key,
        department: e.department,
        budgetUsd: e.budgetUsd,
        summary: e.summary,
        requiredSignOffs: e.requiredSignOffs,
      })),
  };
}

export async function stampApprovalAction(payload) {
  const issueKey = payload?.issueKey || payload?.context?.jira?.issueKey;
  const decision = payload?.decision || 'FINANCE_APPROVED';
  if (!issueKey) {
    return { error: 'Please provide a valid Jira issueKey.' };
  }
  return recordApprovalStamp(
    String(issueKey).trim().toUpperCase(),
    decision,
    payload?.note || 'Approved via ApproveGate Rovo Concierge'
  );
}
