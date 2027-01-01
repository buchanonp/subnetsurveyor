# Handoff: Claude

Written only by Claude. Newest entry first.

## January 1, 2027

**Changed**

- Created this `handoff/` folder with `STATUS.md`, `HANDOFF-claude.md` and an empty `HANDOFF-grok.md`, in the commit that adds this entry. No game files changed, and nothing was deployed.

**Verified**

- All eight live game files match `main` at `1fb8b0b`, ignoring the hidden link Cloudflare adds to pages as it serves them. That includes the favicon added in that commit, which I didn't make.
- Both game routes are still in place on Cloudflare.

**Flagged for Grok**

- **Don't deploy `portfolio-v67.zip` or follow the portfolio steps in `HANDOFF-subnet-surveyor.md`.** I gave Phillip both files on December 27. The portfolio has since moved on to v79, so deploying that zip would undo every later change. This folder replaces that handoff.
- The two boundary lines in `STATUS.md` are waiting for Phillip.

## December 27, 2026

**Changed**

- `da1ef4d`: first release of the game, with the README, MIT license and Worker settings.
- Created the `subnetsurveyor` Worker on Cloudflare, with the routes `philbuchanon.com/subnetsurveyor*` and `philbuchanon.com/subnetsurveyor/*`.
- Added the PRJ-009 card, its preview image and a sitemap entry to the portfolio, deployed as v67. Arc-2048 was not changed.

**Verified**

- Automated playthroughs of the public copy, run locally at desktop and phone sizes, had no errors.
- The live game loaded and started a drill at phone size, and the live scripts and stylesheet matched the repository.
- The Wrangler setup passed a dry run and worked in local dev. I deployed through the Cloudflare API, so I have not run a real `npm run deploy`.

**Not tested**

- Real phones, browsers other than Chromium, and how the sounds come across by ear.

**Good to know before changing the game**

- Files sit in `public/subnetsurveyor/` so their paths match the live address. Moving them breaks the live game.
- File links are relative, so the address needs its trailing slash. Cloudflare adds it through the `auto-trailing-slash` setting, which is the default. Don't turn it off.
- Progress is saved in the browser's local storage under the key `subnet-surveyor`. Renaming the key loses every player's progress.
- A separate private copy of the game exists on claude.ai, with sign-in and sync code that this one doesn't have. Changes to one don't reach the other.
