import Resolver from '@forge/resolver';
import {
  evaluateBusinessIssue,
  recordApprovalStamp,
} from '../lib/businessService';

const resolver = new Resolver();

resolver.define('evaluateBusinessRequest', async (req) => {
  const issueKey = req.payload?.issueKey || req.context?.extension?.issue?.key;
  if (!issueKey) throw new Error('Issue key not found in context.');
  return evaluateBusinessIssue(issueKey);
});

resolver.define('recordApprovalStamp', async (req) => {
  const issueKey = req.payload?.issueKey || req.context?.extension?.issue?.key;
  const decision = req.payload?.decision;
  const note = req.payload?.note || '';
  if (!issueKey) throw new Error('Issue key not found in context.');
  if (!decision) throw new Error('Approval decision is required.');
  return recordApprovalStamp(issueKey, decision, note);
});

export const handler = resolver.getDefinitions();
