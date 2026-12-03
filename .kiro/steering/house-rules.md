---
inclusion: always
---

# ZIZI house rules

These apply in every step. The maintainer owns the project. The Kiro agent proposes and builds, and the maintainer commits.

## Git

1. Never run git add, git commit, git push or any other command that changes git state, staging included, unless the maintainer's latest message gives an explicit go ahead for that exact action. Read only commands such as git ls-files and git status are fine. At the end of each step, list the files to commit and suggest a commit message.

## Cloud and secrets

2. Never deploy. Never run sam deploy, sam sync, cdk deploy, wrangler, or any AWS or Cloudflare CLI command that creates, changes or deletes cloud resources. Never set cloud secrets or environment variables. Write templates and the exact commands, and the maintainer runs them. Local commands without cloud side effects (npm install, npx tsc --noEmit, npm run build, npm run lint, npx vitest --run, sam build, sam validate --lint) are allowed inside an approved step.

3. Never ask the maintainer to paste tokens, keys or secrets into chat. Never put secrets in tracked files. Use .env.example with empty values and gitignore .env. The browser only ever receives VITE_API_BASE_URL and VITE_VAPID_PUBLIC_KEY. No AWS keys and no VAPID private key anywhere in /web.

## Working method

4. Read the existing code before changing anything, and match its patterns. Propose before building anything non trivial: files, interfaces, dependencies, risks, and where the plan looks wrong. Critique the plan, do not just comply. Then stop and wait for approval. Rule 15 narrows this.

5. One step at a time. After each step:
   - report what changed;
   - run npx tsc --noEmit, npm run build and npm run lint in /web (once /web exists), node scripts/check-public.mjs at the repo root, and npx vitest --run once the brain tests exist, and report the real output;
   - append a neutral dated entry to docs/kiro-usage.md, with the date and time from Get-Date;
   - list the files to commit with a suggested message, then stop and wait.

6. No test suites, headless browser tests, sub agents, or dependencies outside the approved list in tech.md without the maintainer's approval. The only test file is web/src/core/brain/brain.test.ts.

7. Mark anything not verified as "unverified" in the step report. If blocked or unsure, stop and ask rather than guess.

## Quality

8. Strict TypeScript (no any, no ts-ignore, no unexplained non null assertions), typed props, semantic and accessible HTML, prefers-reduced-motion respected, no shortcuts that would need redoing.

## Writing style

This covers UI copy, code comments, docs and commit messages.

9. British English. No em dashes, no en dashes, and no hyphens used as dashes: use a full stop or a comma, or rewrite the sentence. Hyphens inside compound words such as low-end are fine. No emojis anywhere. Icons come from lucide-react only. Plain conversational tone. Times as HH:MM in 24 hour form, currency as $X.XX, human readable dates such as Thursday 3 December 2026.

## Culture

10. Shona and Ndebele text is written by the maintainer and never machine translated. Those strings live in web/src/i18n/sn.json and nd.json as "TODO" placeholders. The v1 UI is English only. Owl only. No witchcraft imagery or mention, no tokoloshe, no healers, no skulls, nothing that mocks traditional beliefs. Say "omen" or "sign", never "curse" or "witch". Never use the Great Zimbabwe birds or the Zimbabwe Bird emblem.

## Hackathon

11. The repo is public and MIT licensed (see LICENSE). /.kiro sits at the repo root and is committed. All code is written new, with Kiro, during the submission period. Third party assets (sounds, fonts, models) are credited in CREDITS.md with their licence. Sounds are CC0 or CC BY only, never NC.

12. Anything not needed for the demo goes on the roadmap, not into the build.

## Environment

13. The agent may run read only local commands such as Get-Date, Get-Item, node --version and npm view. It never starts a dev server, a watcher or anything long running. The maintainer runs npm run dev.

14. This workspace is on Windows with PowerShell. Every script is plain Node (.mjs), never bash or PowerShell specific. npm scripts are cross platform: no cp, no rm -rf, no inline environment variables. Any command given to the maintainer is in PowerShell syntax.

## Delivery

15. Where a task's interfaces and behaviour are already in design.md, the spec is the approved proposal: build it and report. Propose first only for a deviation from the design, a new dependency, or anything in /backend that touches IAM.

16. Comments: none by default. Add a comment only when the code cannot say it: a non obvious reason, a browser or platform quirk, a security constraint, or a workaround (with its issue link). Never restate what the code does. Never mention people, conversations, prompts, reviews, plans or AI tools. No commented-out code. No TODO comments: open work goes in tasks.md. Notes about unverified things go in the step report, never in code.

17. Public repo hygiene: every committed file is public. Write steering, spec and docs in a neutral, professional voice for outside readers. Refer to "the maintainer", never by name. Never mention how the project is planned or reviewed, conversations, schedule slips, or AI tools other than Kiro. The maintainer's name appears only in LICENSE, README.md and CREDITS.md. Example env files list their keys with empty values and no comments. Never log or display secrets, including the device secret, even in debug mode. No console output except behind the debug flag. Before every commit list, run node scripts/check-public.mjs and report its output.

18. Never open, read, print or edit any .env file other than .env.example. Never echo secret values in commands, logs or reports. If a task seems to need a secret value, stop and ask.

19. After every step, append new lessons to private/lessons-learnt.md (gitignored): what surprised us, what changed and what to do differently. Never put secrets in it.
