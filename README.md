# ApproveGate — Automated Finance, Legal & Executive Governance Hub for Jira & Confluence

**Codegeist 2026 Submission (`Apps for Business Teams` + `Best App with Atlassian MCP` / `Best Agents`)**

ApproveGate streamlines procurement, legal contract review, vendor onboarding, and executive budget sign-offs directly inside Jira & Confluence with automated multi-tier governance scoring, one-click `Finance Approved` / `Legal Cleared` gates, live **Confluence Executive Brief** generation, and the **`ApproveGate Ops Officer`** Rovo Agent + Atlassian MCP server.

## Architecture
- **Runs on Atlassian (`nodejs24.x`):** All spend, vendor, and legal approval data stays securely inside Atlassian Cloud.
- **Jira Issue Panel (`ApproveGate Business Review`):** Evaluates spend tier, legal/DPA risk flags, budget owner & approvals (`0–100` Governance Score), and enforces `FAST_TRACK` / `FINANCE_GATE` / `EXEC_LEGAL_GATE`.
- **Jira Global Page (`ApproveGate Spend Hub`):** Aggregates tracked spend (`USD`), pending executive/legal bottlenecks, and publishes live **Executive Briefs** to Confluence (`/wiki/api/v2/pages`).
- **Rovo Agent + Atlassian MCP (`rovo:agent`, `rovo:mcp`):** Conversational & MCP-enabled governance reviews.

## Build & Deploy (Atlassian Forge)
```bash
npm install
forge login
forge register
forge deploy -e production
forge install -e production -s <your-site>.atlassian.net -p jira
forge install -e production -s <your-site>.atlassian.net -p confluence
```

## License
Released under the [MIT License](LICENSE).
