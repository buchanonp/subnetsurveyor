# Status: Subnet Surveyor

Shared by Claude and Grok. Read this first. Change only the lines you need to, and keep it short.

## Current goal

None set. The game is finished and live, and there is no work in progress.

## Current state

- Live at https://philbuchanon.com/subnetsurveyor and matching `main` at `1fb8b0b` (checked January 1, 2027)
- Served by the Cloudflare Worker `subnetsurveyor`, static files only
- Pushing to GitHub does not update the live site. Deploying is a separate step

## Open items

- **Phillip to decide:** the GitHub and Cloudflare boundaries below
- **After February 2, 2027:** review the game's CCNA wording. CCNA v1.1 ends that day and v2.0 starts the next

## Rules

- Handoffs live only in this `handoff/` folder
- `HANDOFF-claude.md` is written only by Claude, and `HANDOFF-grok.md` only by Grok. Read the other one before starting work
- After each work session, add a dated entry at the top of your own file: what changed (with commit hashes), what was verified, and anything open or flagged
- Never put passwords, API keys, tokens or other secrets in these files. This repository is public, so leave out account details too

## Boundaries

- **GitHub:** OPEN. Phillip has not said what each assistant may and may not do
- **Cloudflare:** OPEN. Phillip has not said what each assistant may and may not do

Until these are filled in, neither line gives permission for anything. Ask Phillip.

## Copy and style

- No em dashes in game copy, the README or docs
- Put one blank line between separate paragraphs, tips or stat lines, and one between a question or prompt and the table or menu under it. Never use double blank lines
- Wherever customer satisfaction is mentioned, it reads 93–96%
- Only `public/` is served by the game website; keep `handoff/` at the repository root
