<div align="center">

# Subnet Surveyor

**A game that teaches IPv4 subnetting, from reading a mask to planning a VLSM network. Follow the road across the island with a duck in a hard hat, and practice until you're ready for that part of the CCNA and Security+ exams.**

**▶ [Play Subnet Surveyor](https://philbuchanon.com/subnetsurveyor)**

</div>

---

<p align="center">
  <img src="docs/screenshot.png" alt="Subnet Surveyor map: a road with 14 numbered stops across a green island, with flags on the first four stops and a duck in a hard hat" width="720">
</p>

## How to play

Each of the 14 stops has a short lesson and a 10-question drill. Score 70% or better to earn stars. When you're comfortable, try the other modes.

| Mode | What you do |
| --- | --- |
| Map | Work through 14 lessons and drills in order |
| Carve | Cut a block of addresses into subnets that fit each job, a VLSM puzzle |
| Sprint | Answer as many questions as you can in 90 seconds |
| Exam | Sit a timed CCNA or Security+ practice exam, with a report on what to review |
| Field guide | Look up masks, block sizes, private ranges and more |

Stuck on a drill question? Open the reference image, which is matched to the question you're on.

## Features

- **Questions generated in code**, so drills don't run out
- **Worked explanations** after each answer
- **Classes, private ranges, usable hosts and subnets, wildcard masks, VLSM, summarization and segmentation** all covered
- **Sound made with the Web Audio API**, including a duck that quacks happily or angrily. It can be muted
- **Works on phones, tablets and desktops**
- **A finale and certificate** for finishing the whole island

## Tech

- Plain HTML, CSS and JavaScript. No frameworks, no libraries and no build step
- Art is drawn in SVG, and the finale fireworks use canvas
- Hosted as a small Cloudflare Worker that serves static files on the `/subnetsurveyor` path

## Privacy

No accounts, no tracking and no ads. Your progress is kept in your browser's local storage only. The Overpass and Overpass Mono fonts are loaded from Google Fonts.

## Run it locally

There is no build step. Open `public/subnetsurveyor/index.html` in any modern browser.

## Project structure

```
public/subnetsurveyor/
  index.html     Page shell
  style.css      All styles
  engine.js      Subnet math, question generators, exams and Carve levels
  lessons.js     The 14 stops and their lessons
  refs.js        Reference images for the drills
  sound.js       Sound effects and melodies
  app.js         Map, drills, game modes, progress and navigation
wrangler.jsonc   Worker name, routes and settings
docs/            README screenshot
```

## Deploy to Cloudflare

The live game runs as its own Cloudflare Worker named `subnetsurveyor`. It's attached to path routes on philbuchanon.com, so only `/subnetsurveyor` addresses reach it and the rest of the site is untouched.

```bash
npm install
npx wrangler login
npm run deploy
```

To try it locally as a Worker, run `npm run dev` and open http://localhost:8787/subnetsurveyor/.

## Credits

Designed by Phil Buchanon and built with AI-assisted "vibe coding." Fonts: [Overpass](https://fonts.google.com/specimen/Overpass) and [Overpass Mono](https://fonts.google.com/specimen/Overpass+Mono) from Google Fonts.

CCNA is a trademark of Cisco. Security+ is a trademark of CompTIA. This game isn't affiliated with or endorsed by either.

## License

[MIT](LICENSE) © Phil Buchanon
