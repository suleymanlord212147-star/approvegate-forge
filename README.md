# ApproveGate — Business Spend, Contract Risk & Approval Copilot for Jira & Confluence

**Codegeist 2026 Submission (`Apps for Business Teams` + `Best Agents`)**

ApproveGate empowers **Finance, Legal, Procurement, HR, and Marketing** teams inside Jira & Confluence with automated spend-tier routing, legal red-flag clause detection, one-click approval stamps, Confluence Executive Brief publishing, and the **`ApproveGate Business Concierge`** Rovo Agent.

## Core Capabilities
1. **Business Review Issue Panel (`jira:issuePanel`):**
   - Automatically extracts spend (`$ USD`), department (`Finance`, `Legal`, `HR`, `Marketing`, `Procurement`), compliance artifacts (`NDA`, `MSA`, `DPA`, `SOC2`, `Quote`), and legal red-flag clauses (`auto-renewal`, `indemnity`, `exclusivity`, `penalty`).
   - Routes each ticket into `FAST TRACK`, `FINANCE REVIEW`, or `EXEC & LEGAL GATE`.
   - One-click **Finance Approved**, **Legal Cleared**, and **Request Revision** stamps with Jira label synchronization.
2. **ApproveGate Spend & Approval Hub (`jira:globalPage`):**
   - Portfolio spend tracker (`Tracked Spend $`, `Fast Track`, `Finance Review`, `Exec & Legal Gate`).
   - One-click **Publish Executive Brief** to Confluence Cloud (`/wiki/api/v2/pages`).
3. **`ApproveGate Business Concierge` (`rovo:agent` + 3 `action`s):**
   - Conversational Rovo Agent for querying spend escalations, reviewing contracts, and recording approval stamps.
