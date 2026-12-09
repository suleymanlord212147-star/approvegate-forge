import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  Heading,
  Inline,
  Lozenge,
  ProgressBar,
  SectionMessage,
  Spinner,
  Stack,
  Text,
} from '@forge/react';
import { invoke } from '@forge/bridge';

function getGateAppearance(tier) {
  if (tier === 'FAST_TRACK') return 'success';
  if (tier === 'FINANCE_REVIEW') return 'moved';
  return 'removed';
}

function getGateLabel(tier) {
  if (tier === 'FAST_TRACK') return 'FAST TRACK';
  if (tier === 'FINANCE_REVIEW') return 'FINANCE REVIEW';
  return 'EXEC & LEGAL GATE';
}

const BusinessIssuePanel = () => {
  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyDecision, setBusyDecision] = useState('');
  const [banner, setBanner] = useState(null);
  const [error, setError] = useState('');

  const loadEvaluation = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await invoke('evaluateBusinessRequest');
      setEvaluation(data);
    } catch (err) {
      setError(err?.message || 'Failed to evaluate business request.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvaluation();
  }, []);

  const handleStamp = async (decision, labelText) => {
    setBusyDecision(decision);
    setBanner(null);
    setError('');
    try {
      const res = await invoke('recordApprovalStamp', { decision });
      if (res?.evaluation) setEvaluation(res.evaluation);
      setBanner({
        appearance: decision === 'REVISION_REQUESTED' ? 'warning' : 'success',
        title: `${labelText} recorded`,
        text: `Applied Jira label "${res.appliedLabel}" and logged governance stamp on ${res.evaluation?.key || 'this request'}.`,
      });
    } catch (err) {
      setError(err?.message || 'Failed to record approval stamp.');
    } finally {
      setBusyDecision('');
    }
  };

  if (loading && !evaluation) {
    return (
      <Box padding="space.200">
        <Inline space="space.100" alignBlock="center">
          <Spinner size="medium" />
          <Text>Evaluating budget tier, legal clauses, and sign-offs...</Text>
        </Inline>
      </Box>
    );
  }

  return (
    <Box padding="space.150">
      <Stack space="space.150">
        {error ? (
          <SectionMessage appearance="error" title="Governance Error">
            <Text>{error}</Text>
          </SectionMessage>
        ) : null}

        {banner ? (
          <SectionMessage appearance={banner.appearance} title={banner.title}>
            <Text>{banner.text}</Text>
          </SectionMessage>
        ) : null}

        {evaluation ? (
          <>
            <Inline spread="space-between" alignBlock="center">
              <Stack space="space.050">
                <Heading as="h3">
                  Governance Score: {evaluation.score}/100
                </Heading>
                <Text>
                  Dept: {evaluation.department} · Spend: ${evaluation.budgetUsd.toLocaleString()} USD · Owner: {evaluation.assigneeName}
                </Text>
              </Stack>
              <Lozenge appearance={getGateAppearance(evaluation.tier)} isBold>
                {getGateLabel(evaluation.tier)}
              </Lozenge>
            </Inline>

            <ProgressBar
              value={Math.max(0, Math.min(1, evaluation.score / 100))}
              appearance={evaluation.tier === 'FAST_TRACK' ? 'success' : 'default'}
              ariaLabel="Governance Score"
            />

            <Stack space="space.075">
              <Heading as="h4">Business &amp; Compliance Controls</Heading>
              {evaluation.gates.map((g) => (
                <Box
                  key={g.id}
                  padding="space.100"
                  backgroundColor="color.background.neutral"
                >
                  <Inline spread="space-between" alignBlock="center">
                    <Stack space="space.025">
                      <Text>{g.label}</Text>
                      <Text>{g.detail}</Text>
                    </Stack>
                    <Inline space="space.100" alignBlock="center">
                      <Text>
                        {g.points}/{g.maxPoints}
                      </Text>
                      <Lozenge appearance={g.passed ? 'success' : 'moved'}>
                        {g.passed ? 'CLEARED' : 'REVIEW'}
                      </Lozenge>
                    </Inline>
                  </Inline>
                </Box>
              ))}
            </Stack>

            {evaluation.requiredSignOffs.length > 0 ? (
              <SectionMessage
                appearance={evaluation.tier === 'EXEC_LEGAL_GATE' ? 'error' : 'warning'}
                title="Required Approvals & Next Steps"
              >
                <Stack space="space.050">
                  {evaluation.requiredSignOffs.map((item, idx) => (
                    <Text key={idx}>• {item}</Text>
                  ))}
                </Stack>
              </SectionMessage>
            ) : (
              <SectionMessage appearance="success" title="All Business Gates Cleared">
                <Text>
                  Budget, legal clauses, compliance docs, and stakeholder sign-offs are verified.
                </Text>
              </SectionMessage>
            )}

            <Inline space="space.100" shouldWrap>
              <Button
                appearance="primary"
                isDisabled={Boolean(busyDecision)}
                onClick={() => handleStamp('FINANCE_APPROVED', 'Finance Approval')}
              >
                {busyDecision === 'FINANCE_APPROVED' ? 'Recording...' : 'Finance Approved'}
              </Button>
              <Button
                appearance="default"
                isDisabled={Boolean(busyDecision)}
                onClick={() => handleStamp('LEGAL_CLEARED', 'Legal Clearance')}
              >
                {busyDecision === 'LEGAL_CLEARED' ? 'Recording...' : 'Legal Cleared'}
              </Button>
              <Button
                appearance="warning"
                isDisabled={Boolean(busyDecision)}
                onClick={() => handleStamp('REVISION_REQUESTED', 'Revision Hold')}
              >
                {busyDecision === 'REVISION_REQUESTED' ? 'Holding...' : 'Request Revision'}
              </Button>
              <Button
                appearance="subtle"
                isDisabled={Boolean(busyDecision) || loading}
                onClick={loadEvaluation}
              >
                Refresh
              </Button>
            </Inline>
          </>
        ) : null}
      </Stack>
    </Box>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <BusinessIssuePanel />
  </React.StrictMode>
);
