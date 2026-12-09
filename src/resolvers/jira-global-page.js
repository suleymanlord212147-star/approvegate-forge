import Resolver from '@forge/resolver';
import {
  getBusinessPortfolio,
  publishExecutiveBrief,
  recordApprovalStamp,
} from '../lib/businessService';

const resolver = new Resolver();

resolver.define('getBusinessPortfolio', async (req) => {
  const projectKey = req.payload?.projectKey || '';
  return getBusinessPortfolio(projectKey);
});

resolver.define('recordPortfolioApproval', async (req) => {
  const { issueKey, decision, note } = req.payload || {};
  if (!issueKey || !decision) {
    throw new Error('issueKey and decision are required.');
  }
  return recordApprovalStamp(issueKey, decision, note || '');
});

resolver.define('publishExecutiveBrief', async (req) => {
  const { spaceId, projectKey } = req.payload || {};
  if (!spaceId) throw new Error('spaceId is required.');
  return publishExecutiveBrief(spaceId, projectKey || '');
});

export const handler = resolver.getDefinitions();
