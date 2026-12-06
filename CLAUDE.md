# CLAUDE.md

Portfolio site for audreylohmann.ch. Plain HTML/CSS/JS, served and built with Vite.

## Branches

- `main` is the live site: GitHub Pages publishes it, so every push to `main` goes live. Leave it untouched until Audrey decides to go live.
- `production` is the working base: the current state of the new site. It is not merged into `main` yet.
- New features get their own branch from `production` (e.g. `git checkout -b feature-name production`). Finished feature branches are merged back into `production`, not into `main`.
- Feature branches are kept after merging, as a record of each feature.
- `new-project-page-design` (STUDAZ page, project navigation) split off long before `production` and is not merged into it yet; expect conflicts in `index.html` and `Scripts/script-Three.js` when it is.

## Review workflow (always follow)

Audrey reviews every change in VS Code before it goes anywhere else.

1. **Pull first.** Before starting any task, pull the branch you work on. Audrey may have pushed her own edits.
2. **Work only on the branch you were given.** Usually a feature branch; `production` only when Audrey says so. Never commit or push to `main`.
3. **Small, clear commits.** One logical change per commit, with a message that says what changed and why, so each one reads well as a diff.
4. **Push, never merge on your own.** Push to the branch and stop. Merge (e.g. a feature branch into `production`) only when Audrey explicitly asks for that merge. Never rebase or force-push.
5. **No pull requests unless asked.**
6. **Respect Audrey's edits.** If she changed something you wrote, keep her version. Don't revert it or "fix" it back. Ask if it conflicts with the task.
7. **Report back briefly.** List the files changed, any decisions she might want to change, and anything you saw but left alone.
8. **Typos: fix freely, but never touch names.** You may fix spelling mistakes in ordinary words (German or English) without asking, and list them in your report. Never change names of any kind: project names, people's names, company or school names, brand names. Their spelling and capitalisation stay exactly as written (e.g. `STUDAZ`, `Bepanda`, `ZHdK`, `Rheinmetall`).

## Project notes

- Run locally: `npm install`, then `npm run dev`. Pages use root-relative paths (`/Styles/...`), so open them through the dev server, not as files.
- GitHub Pages serves the files from `main` as they are, without a Vite build. Bare imports like `three` work live only through the importmap in each page (CDN), so keep it when adding scripts.
- Pages: `index.html`, `about.html`, project pages in `Projekte/`.
- **One interaction = one JS file + one CSS file** (e.g. `Scripts/script-LetterFlip.js` + `Styles/styleLetterFlip.css`). Timings and colours go in CSS variables at the top of the CSS file, so Audrey can tune them there.
- Landing page sections are built from Figma frames: class names are the Figma layer names, `--u` is one Figma pixel scaled to the page width, elements are placed with `--x` / `--y` (see `Styles/styleLanding.css`).
- Shared button: `Btn-text` with one hover sweep for every button (`Styles/styleButtonInteraction.css`); disabled state via `aria-disabled="true"`.
- 3D: three.js from `node_modules`. Reference models and images with `new URL('../media/...', import.meta.url)` so Vite bundles them.
- Old experiments live in `UnusedScripts/`; don't wire them back in.
- Accent colours: `#ff00aa` (site hover) and `#e943c2` (project nav, from Figma).
- Designs live in the Figma file `portfolio-website`. Implement from the Figma components, not from screenshots.
