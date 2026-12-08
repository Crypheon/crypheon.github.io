# crypheon.github.io

The Crypheon website. The live site is **https://crypheon.com**, served from our own server. GitHub Pages also serves this copy at https://crypheon.github.io/.

**Do not add a `CNAME` file or set a custom domain in GitHub Pages.** crypheon.com must keep pointing at our server (see `source/DEPLOY.md`).

## What is here

| Path | What it is |
|---|---|
| `index.html`, `styles.css`, `app.js`, `privacy.html`, `assets/` | The built site, exactly as deployed to crypheon.com |
| `source/src/` | Site source: template, sections, base styles and scripts, logo and font assets |
| `source/build.mjs` | Build script (Node 18+, no dependencies) |
| `source/server/leads/` | The small receiver behind the request form (`/api/lead` on crypheon.com) |
| `source/DEPLOY.md` | How the live site and the form receiver are deployed |

**One difference from crypheon.com:** in this copy, the request form posts to `https://crypheon.com/api/lead`, so it works here too. The source keeps `/api/lead`.

## Rebuild

```bash
cd source && node build.mjs --prod   # writes source/dist/
```

Copy `source/dist/*` (without `CNAME`) to the repository root. Then change the form action in the root `index.html` to `https://crypheon.com/api/lead`.

The previous one-page version of this repository is in the git history (commit `880d290`).
