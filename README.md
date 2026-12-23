# Humza Ahmad, portfolio

One page with two sides. The switch at the bottom changes between them.

- `/` opens on Engineer
- `/?side=creator` opens on Creator

## Run it

Needs Node.js 22 or newer.

```
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173).

## Change the content

| What | Where |
|---|---|
| Text, links, projects, LED wall words, timeline dates | `src/content.ts` |
| Colours | the `.site` and `.site.creator` blocks in `src/styles.css` (one per side); the dust's are the `pale` and `deep` lines near the end of the vertex shader in `src/field/shader.ts`; the LED wall's are at the top of `src/components/LedWall.tsx` |
| Resume | replace `public/Humza_Ahmad_Resume.pdf`, keep the file name |
| Picture shown when the link is shared | `public/og.jpg` (1200 x 630) |
| Forms the dust takes | `src/field/shapes.ts`; which section uses which is set by `data-field` in the components |
| Labels on those forms | `art` at the top of `src/components/Engineer.tsx` |
| Flat diagrams, used when a browser has no WebGL | `src/diagrams/` |

## Put it online

1. Create an empty repository on GitHub, for example `portfolio`.
2. In this folder:

   ```
   git init -b main
   git add .
   git commit -m "Portfolio site"
   git remote add origin https://github.com/n0th1ngg05/portfolio.git
   git push -u origin main
   ```

3. On Netlify choose **Add new project**, then **Import an existing project**, and pick the repository. The build settings come from `netlify.toml`, so change nothing and deploy.
4. In the project's settings, change the project name to pick your address, such as `humza-ahmad.netlify.app`, then trigger one more deploy so the share image and sitemap use the new address.

Every push to `main` after that updates the site.
