# Freelance Agent — Product Plan

## Product goal
Transform the existing Business Agent AI workspace into a personal AI Freelance Manager that helps the owner win suitable work on Fiverr, Upwork, and Truelancer using evidence from connected GitHub repositories and a verified skills profile.

## Product principles
- Evidence first: never claim a skill, result, client, certification, or work history that is not supported by user-provided facts or linked project evidence.
- Human approval: profile changes, proposals, messages, bids, contracts, payments, and final deliveries require explicit user approval unless a marketplace officially supports a narrower safe automation.
- Platform compliance: use official APIs/MCP/OAuth integrations where available; never bypass login protections, scrape restricted interfaces, or automate around platform safeguards.
- Least privilege: request only the minimum scopes and store marketplace tokens server-side.
- Explainability: every job match and proposal must show which skills, repositories, files, and project evidence support it.
- Low-cost first: begin with the existing React/Vite + Supabase stack and keep AI providers configurable.

## MVP modules
1. **Freelancer profile**
   - Skills, tools, education, certifications, languages, availability, hourly/fixed-price preferences.
   - Separate verified facts from AI-generated suggestions.
   - Draft profile title, overview, service descriptions, and portfolio summaries.
2. **GitHub portfolio analyzer**
   - Connect GitHub using OAuth / approved GitHub app access.
   - Import selected repositories, README files, languages, topics, releases, and project links.
   - Summarize each project and map it to demonstrable skills.
   - User confirms which repositories may be shown to clients.
3. **Opportunity inbox**
   - Store job/project links and permitted job details from approved connectors or user-added links.
   - Match jobs against the verified skills and selected portfolio.
   - Score fit, budget, risk, experience gap, and estimated effort; explain the score.
4. **Proposal studio**
   - Draft a tailored proposal with a relevant project link, realistic approach, timeline, and price range.
   - Never invent experience or claim a repository demonstrates features it does not contain.
   - Require review and approval before any submission or client message.
5. **Marketplace connections**
   - Fiverr: official API integration only after Fiverr approves the app and grants scopes.
   - Upwork: official Upwork MCP/API route only where the user's account, permissions, and intended use are eligible.
   - Truelancer: no official public developer API has yet been verified; support user-added opportunities and draft preparation until an authorized integration is confirmed.
6. **Activity and performance**
   - Track imported opportunities, proposal drafts, approved submissions, replies, interviews, wins/losses, and income.
   - Avoid collecting unnecessary client personal data.

## Proposed technical architecture
- Frontend: existing React + Vite + TypeScript app.
- Backend/data: existing Supabase Auth + PostgreSQL + Edge Functions.
- AI provider layer: server-side provider adapter (Gemini initially; optional OpenAI/Anthropic when keys and budget are available).
- Connectors: isolated marketplace adapters; GitHub integration separate from marketplace integrations.
- Secrets: OAuth tokens and model API keys stored server-side only; never in frontend code or Git.
- Background jobs: scheduled matching and reminders only for data sources and actions explicitly authorized by the relevant platform.

## First implementation sequence
1. Rebrand the current business workspace into Freelance Agent without deleting the existing code.
2. Add freelancer profile and verified skills data model.
3. Add GitHub repository connection and portfolio evidence model.
4. Build opportunity inbox and transparent skill-match scoring using sample/user-added opportunities.
5. Build proposal drafting with mandatory approval.
6. Add marketplace connectors one by one after access requirements are confirmed.

## Initial verified user context to confirm in onboarding
Potential skills: Excel, SQL/MySQL, Python, Pandas, Power BI, data cleaning, data visualization, HTML/CSS/JavaScript.
Potential portfolio evidence: IPL SQL analysis, Spotify data analysis (Python/Pandas/MySQL/Power BI), Employee Salary Calculator, EduTrack 360.
Education: B.Sc. Mathematics.
These are prefilled suggestions only; the user must confirm each item and provide the relevant repository URLs before it is used in a public profile or proposal.

## Non-goals for the MVP
- No automatic mass bidding or spam.
- No bypassing CAPTCHAs, MFA, rate limits, or platform restrictions.
- No storing marketplace passwords.
- No claiming 24/7 unattended operation before approved integrations and reliable hosting exist.
- No guaranteed client acquisition or earnings.
