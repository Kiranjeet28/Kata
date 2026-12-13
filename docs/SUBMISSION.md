# Submission checklist

Reviewed December 13, 2026 (IST). This checklist uses the Incubyte assessment's public GitHub link or Git bundle submission options.

| Item | Evidence or status |
| --- | --- |
| Public repository | [Kiranjeet28/Kata](https://github.com/Kiranjeet28/Kata) showed a Public badge. Its `main` was `7a8b2e97` with 43 commits. The local `main` was `91618d40` with 49 commits. |
| Fresh repository | The local root commit is `617d6594`, dated December 12, 2026 at 04:53:29 IST. Its tree contained only `README.md`. Confirm it postdates assessment receipt and that the repo was created for this kata. |
| README deliverables | Setup for both services, technology stack, architecture, API usage, four local screenshots, the test report link, and `My AI Usage` are included. The author's reflection is open. |
| TDD history | `d4ed1135` and `d9ee9534` are an identifiable frontend Red → Green pair. Several early backend commits combine implementation and tests. A consistent backend Red → Green → Refactor sequence could not be established from the history reviewed. |
| AI co-authorship | The local history audit below found formatting gaps. AI attribution remains open. |
| AI chat history | [`prompts/`](../prompts/) includes three ChatGPT conversation copies, one Codex conversation copy, and [two verified public Gemini links](../prompts/Gemini%20-%20Public%20Share%20Links.txt). Further originals are needed to verify coverage of every assessment session. |
| Test report and verification | [Test report](TEST-REPORT.md) records fresh checks against application revision `91618d40`. The submission commit and signed-in checks with real Supabase accounts are pending. |
| API requirements | The assessment groups event endpoints under protected routes. The implementation deliberately exposes `GET /api/events` for the public catalog and requires sign-in on `GET /api/events/search`. Review this access difference before submission. |
| Optional live app | The [Vercel demo](https://kata-cyan.vercel.app/) loaded the public catalog and opened sign-in through the app navigation. Direct access to `/bookings` and a refresh of `/login` returned 404. The site serves an earlier build and needs a single-page app fallback before final verification. |

## AI co-authorship audit

Scope is all 49 commits reachable from local `main` at `91618d40`. Of these, 29 contain AI attribution text. GitHub displays Copilot as a co-author on `d1cfeb10`. That message ends in a syntactically valid trailer after one blank line. The assessment requests two empty lines. Two other messages end in a Gemini trailer directly below the subject, with Copilot attribution embedded in the subject.

| Finding | Commits |
| --- | --- |
| GitHub-recognized Copilot trailer with one blank line | `d1cfeb10` |
| Standalone Gemini trailer without a separating blank line, plus inline Copilot attribution | `d6869df9`, `0032f670` |
| Inline, malformed, or prose attribution | `91618d40`, `eb8ffe30`, `7fd982be`, `0a0deca1`, `34827675`, `a19487b9`, `b63ccdee`, `1c311598`, `13eedc0d`, `a59405b3`, `d4f67af4`, `40d7da3c`, `bbb0482c`, `0b6b558d`, `d9ee9534`, `d4ed1135`, `c1fc0b2b`, `03c13336`, `42f1c64e`, `f1522047`, `805da8a5`, `23ffa85e`, `889e6426`, `9ba26a75`, `c7d7b331`, `bbef7853` |
| No AI attribution identified in the message | 20 commits. Confirm which of these involved AI using the original sessions and the author's own records. |

For an AI-assisted commit, put each tool on its own `Co-authored-by: Tool Name <email>` line at the end of the message, following the assessment's two-empty-line separation. Include OpenAI Codex in the commit that adds the assisted submission documentation. Editing published commit messages changes commit SHAs and can require a coordinated force-push.
