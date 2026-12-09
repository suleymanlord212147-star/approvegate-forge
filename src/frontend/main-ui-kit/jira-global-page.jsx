import React, { useEffect, useMemo, useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  DynamicTable,
  Heading,
  Inline,
  Lozenge,
  ProgressBar,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Tab,
  TabList,
  TabPanel,
  Tabs,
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

const BusinessGlobalHub = () => {
  const [portfolio, setPortfolio] = useState(null);
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedSpace, setSelectedSpace] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [banner, setBanner] = useState(null);
  const [error, setError] = useState('');

  const loadPortfolio = async (projectKey = selectedProject) => {
    setLoading(true);
    setError('');
    try {
      const data = await invoke('getBusinessPortfolio', { projectKey });
      setPortfolio(data);
      if (!selectedSpace && data?.spaces?.length > 0) {
        setSelectedSpace(data.spaces[0].id);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load ApproveGate portfolio.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPortfolio('');
  }, []);

  const projectOptions = useMemo(() => {
    const base = [{ label: 'All Business Projects', value: '' }];
    if (!portfolio?.projects) return base;
    return [
      ...base,
      ...portfolio.projects.map((p) => ({
        label: `${p.name} (${p.key})`,
        value: p.key,
      })),
    ];
  }, [portfolio]);

  const spaceOptions = useMemo(() => {
    if (!portfolio?.spaces) return [];
    return portfolio.spaces.map((s) => ({
      label: `${s.name} (${s.key})`,
      value: s.id,
    }));
  }, [portfolio]);

  const handleQuickApprove = async (issueKey) => {
    setBusyKey(issueKey);
    setBanner(null);
    setError('');
    try {
      const res = await invoke('recordPortfolioApproval', {
        issueKey,
        decision: 'FINANCE_APPROVED',
        note: 'Fast-approved from ApproveGate Spend & Approval Hub',
      });
      setBanner({
        appearance: 'success',
        title: `Finance Approval recorded on ${issueKey}`,
        text: `Updated governance score: ${res.evaluation?.score}/100 (${res.appliedLabel}).`,
      });
      await loadPortfolio(selectedProject);
    } catch (err) {
      setError(err?.message || `Failed to approve ${issueKey}`);
    } finally {
      setBusyKey('');
    }
  };

  const handlePublishBrief = async () => {
    if (!selectedSpace) {
      setError('Select a Confluence space first.');
      return;
    }
    setPublishing(true);
    setBanner(null);
    setError('');
    try {
      const res = await invoke('publishExecutiveBrief', {
        spaceId: selectedSpace,
        projectKey: selectedProject,
      });
      setBanner({
        appearance: 'success',
        title: 'Confluence Executive Brief Published',
        text: `Created page "${res.title}" (Page ID: ${res.pageId}).`,
      });
    } catch (err) {
      setError(err?.message || 'Failed to publish Executive Brief.');
    } finally {
      setPublishing(false);
    }
  };

  const tableHead = {
    cells: [
      { key: 'key', content: 'Key', isSortable: true },
      { key: 'dept', content: 'Dept' },
      { key: 'spend', content: 'Spend (USD)', isSortable: true },
      { key: 'summary', content: 'Business Request' },
      { key: 'score', content: 'Score', isSortable: true },
      { key: 'gate', content: 'Approval Gate' },
      { key: 'next', content: 'Required Sign-Off' },
      { key: 'action', content: 'Action' },
    ],
  };

  const buildRows = (items) =>
    items.map((ev) => ({
      key: ev.key,
      cells: [
        { key: 'key', content: <Text>{ev.key}</Text> },
        { key: 'dept', content: <Lozenge>{ev.department}</Lozenge> },
        { key: 'spend', content: <Text>${ev.budgetUsd.toLocaleString()}</Text> },
        { key: 'summary', content: <Text>{ev.summary}</Text> },
        { key: 'score', content: <Text>{ev.score}/100</Text> },
        {
          key: 'gate',
          content: (
            <Lozenge appearance={getGateAppearance(ev.tier)} isBold>
              {getGateLabel(ev.tier)}
            </Lozenge>
          ),
        },
        {
          key: 'next',
          content: <Text>{ev.requiredSignOffs[0] || 'Cleared to proceed'}</Text>,
        },
        {
          key: 'action',
          content: (
            <Button
              appearance="subtle"
              isDisabled={busyKey === ev.key}
              onClick={() => handleQuickApprove(ev.key)}
            >
              {busyKey === ev.key ? 'Saving...' : 'Approve Finance'}
            </Button>
          ),
        },
      ],
    }));

  const allItems = portfolio?.evaluations || [];
  const escalatedItems = allItems.filter((e) => e.tier !== 'FAST_TRACK');
  const stats = portfolio?.stats || {
    total: 0,
    avgScore: 0,
    totalSpendUsd: 0,
    fastTrackCount: 0,
    financeReviewCount: 0,
    execGateCount: 0,
  };

  return (
    <Box padding="space.300">
      <Stack space="space.250">
        <Inline spread="space-between" alignBlock="center">
          <Stack space="space.050">
            <Heading as="h1">ApproveGate Spend &amp; Approval Hub</Heading>
            <Text>
              Cross-functional governance for Finance, Legal, Procurement, HR &amp; Marketing requests in Jira and Confluence.
            </Text>
          </Stack>
          <Inline space="space.150" alignBlock="center">
            <Box>
              <Select
                options={projectOptions}
                value={projectOptions.find((o) => o.value === selectedProject) || projectOptions[0]}
                onChange={(opt) => {
                  const val = opt?.value || '';
                  setSelectedProject(val);
                  loadPortfolio(val);
                }}
                placeholder="Filter by project"
              />
            </Box>
            <Button appearance="primary" isDisabled={loading} onClick={() => loadPortfolio(selectedProject)}>
              {loading ? 'Refreshing...' : 'Refresh Hub'}
            </Button>
          </Inline>
        </Inline>

        {error ? (
          <SectionMessage appearance="error" title="Error">
            <Text>{error}</Text>
          </SectionMessage>
        ) : null}

        {banner ? (
          <SectionMessage appearance={banner.appearance} title={banner.title}>
            <Text>{banner.text}</Text>
          </SectionMessage>
        ) : null}

        {loading && !portfolio ? (
          <Inline space="space.100" alignBlock="center">
            <Spinner size="large" />
            <Text>Auditing business spend, contracts, and sign-offs...</Text>
          </Inline>
        ) : (
          <>
            <Inline space="space.200" shouldWrap>
              <Box padding="space.200" backgroundColor="color.background.neutral">
                <Stack space="space.050">
                  <Text>Tracked Spend</Text>
                  <Heading as="h2">${stats.totalSpendUsd.toLocaleString()}</Heading>
                  <Text>Avg Governance: {stats.avgScore}/100</Text>
                  <ProgressBar
                    value={Math.max(0, Math.min(1, stats.avgScore / 100))}
                    appearance={stats.avgScore >= 80 ? 'success' : 'default'}
                    ariaLabel="Average governance score"
                  />
                </Stack>
              </Box>
              <Box padding="space.200" backgroundColor="color.background.neutral">
                <Stack space="space.050">
                  <Text>Fast Track</Text>
                  <Heading as="h2">{stats.fastTrackCount}</Heading>
                  <Lozenge appearance="success">CLEARED</Lozenge>
                </Stack>
              </Box>
              <Box padding="space.200" backgroundColor="color.background.neutral">
                <Stack space="space.050">
                  <Text>Finance Review</Text>
                  <Heading as="h2">{stats.financeReviewCount}</Heading>
                  <Lozenge appearance="moved">$5K–$25K TIER</Lozenge>
                </Stack>
              </Box>
              <Box padding="space.200" backgroundColor="color.background.neutral">
                <Stack space="space.050">
                  <Text>Exec &amp; Legal Gate</Text>
                  <Heading as="h2">{stats.execGateCount}</Heading>
                  <Lozenge appearance="removed">HIGH SPEND / LEGAL</Lozenge>
                </Stack>
              </Box>
            </Inline>

            <Tabs id="approvegate-tabs">
              <TabList>
                <Tab>All Business Requests ({allItems.length})</Tab>
                <Tab>Finance &amp; Legal Escalations ({escalatedItems.length})</Tab>
                <Tab>Confluence Brief &amp; Rovo Concierge</Tab>
              </TabList>

              <TabPanel>
                <Box paddingBlockStart="space.200">
                  <DynamicTable
                    head={tableHead}
                    rows={buildRows(allItems)}
                    rowsPerPage={10}
                    emptyView={<Text>No business requests found in this scope.</Text>}
                  />
                </Box>
              </TabPanel>

              <TabPanel>
                <Box paddingBlockStart="space.200">
                  <DynamicTable
                    head={tableHead}
                    rows={buildRows(escalatedItems)}
                    rowsPerPage={10}
                    emptyView={<Text>All business requests are Fast Track cleared!</Text>}
                  />
                </Box>
              </TabPanel>

              <TabPanel>
                <Box paddingBlockStart="space.200">
                  <Stack space="space.200">
                    <Box padding="space.200" backgroundColor="color.background.neutral">
                      <Stack space="space.150">
                        <Heading as="h3">Publish Executive Spend &amp; Contract Brief to Confluence</Heading>
                        <Text>
                          Generate a live Confluence decision brief summarizing department spend, legal red-flag clauses, and pending sign-offs.
                        </Text>
                        {spaceOptions.length > 0 ? (
                          <Inline space="space.150" alignBlock="center">
                            <Box>
                              <Select
                                options={spaceOptions}
                                value={spaceOptions.find((s) => s.value === selectedSpace) || spaceOptions[0]}
                                onChange={(opt) => setSelectedSpace(opt?.value || '')}
                                placeholder="Select Confluence space"
                              />
                            </Box>
                            <Button
                              appearance="primary"
                              isDisabled={publishing}
                              onClick={handlePublishBrief}
                            >
                              {publishing ? 'Publishing...' : 'Publish Executive Brief'}
                            </Button>
                          </Inline>
                        ) : (
                          <Text>No Confluence spaces found on this site.</Text>
                        )}
                      </Stack>
                    </Box>

                    <SectionMessage appearance="information" title="ApproveGate Business Concierge (Rovo Agent) Active">
                      <Text>
                        Business teams can ask the "ApproveGate Business Concierge" Rovo Agent to review contracts, list spend over $5k, or stamp Finance/Legal approvals directly in Jira.
                      </Text>
                    </SectionMessage>
                  </Stack>
                </Box>
              </TabPanel>
            </Tabs>
          </>
        )}
      </Stack>
    </Box>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <BusinessGlobalHub />
  </React.StrictMode>
);
