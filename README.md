# Darren Labs

<p align="center">
  <img src="docs/assets/darren-labs-site-hero.webp" alt="Darren Labs banner">
</p>

**Darren Labs** is an agentic AI studio. We design and ship agentic AI systems that build real software.

Live site: **https://darrenlabs.pages.dev/**

## What this repo is

The source of the whole Darren Labs site, the Academy included. Pages are plain HTML, CSS and a little JavaScript, put together by one small build script. There is no framework and nothing to install.

## The studio

- **Founder:** Tri Adi S, professionally known as Darren Lieu. CEO of Darren Labs, working toward becoming an AI architect: setting direction while agents own execution, sequencing, and verification.
- **Method:** Brief, generate, verify, fix, re-verify. One person sets the direction. Agents build. A human verifies the result.

## Flagships

1. **VoltWorks Power** - power-system CAD that removes repetitive drafting. True-scale 3D (1 unit = 1 m), a single-line-diagram (SLD) builder with an integrated 3D view, and engineering calculators that show their work (IEC 60364 and 60909, IEEE 1584-2018, NFPA 70E).
2. **MEP Suits** - a building-services mechanical toolkit, built by an engineer for the plant room. Eight calculators (Duct Sizer, Psychrometrics, Ventilation, Pipe Hydraulics, Water and Coil Loads, Fan Laws, Room Cooling Load, Unit Converter) plus a 3D System Viewer linked live to the duct and pipe calculators. A design aid: results must be verified by a licensed engineer before construction or procurement.
3. **AI Architecture Patterns** - a visual design library for AI systems: diagrams, trade-offs, runnable demos, and guidance on when not to use each pattern.

## Structure

```
index.html, 404.html   Send visitors of the old GitHub Pages address to the live site. Not part of the build
src/pages/       One file per page: a line of settings, then the page content
src/partials/    Head, header, footer, menu and search, shared by every page
src/static/      Styles, scripts, pictures and _headers, copied as they are
src/worker/      The Academy server: exam, credential records, certificates
src/print.py     Draws the sky, models, bench and lab note pictures in src/static/assets/art.
                 tan, blue, orange and pink there are the pictures from the site before this one
build.mjs        Puts all of it into dist/
models/          Open-source GLB models from the earlier 3D home page, not used now (see ASSETS.md)
```

## Build and look at it

```sh
node build.mjs
python3 -m http.server 8000 -d dist
```

Then open http://localhost:8000. The exam and the credential check need the server part, so they only answer on Cloudflare.

## Publish

The site is the Cloudflare Pages project `darrenlabs`. Merging here does not publish anything. Always publish the `dist` folder, never the repository root:

```sh
node build.mjs
npx wrangler pages deploy dist --project-name darrenlabs --branch preview   # a private look first
npx wrangler pages deploy dist --project-name darrenlabs --branch main      # the live site
```

`_worker.js` has to be deployed as the Pages worker. Wrangler does that by itself. An upload that treats it as an ordinary file switches off the exam and the credential check, and shows the file to everyone. To check after a deploy, open `/api/health`: it should answer `"ok":true`, and `/_worker.js` should not show code.

## Academy data

One KV namespace, bound as `ACADEMY_KV`. The exam questions and answers are in the key `bank:l1`. They are not in this repository, because it is public. Every address other than `darrenlabs.pages.dev` keeps its own test records under `preview:`.

## Contact form

The form on the Company page sends through Web3Forms, with feedback on success or failure.

## Support

The Darren Labs site is maintained by Darren Labs. Use [GitHub Issues](https://github.com/DarthSandD/darren-labs-site/issues) for bugs and feature requests. For Darren Labs projects and contact routes, see [darrenlabs.pages.dev](https://darrenlabs.pages.dev/).

## License

MIT. See [LICENSE](LICENSE).
