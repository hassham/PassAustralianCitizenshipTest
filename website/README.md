# Pass Citizenship Test website

A static Astro site: a timed mock test, topic practice, guides and app download links. It builds from the
app's own data (`../assets/data/`) and store artwork (`../store-assets/`). No server, database, cookies or
tracking scripts.

## Run it

Needs Node 24.

```bash
npm install
npm run dev       # local development
npm test          # exam rules and question set
npm run build     # output in dist/
npm run check     # checks the built pages
npm run preview   # serve dist/ locally
```

## Deploy on Vercel

1. Import the repository as a project.
2. Set **Root Directory** to `website`.
3. In the Root Directory settings, enable **Include source files outside of the Root Directory in the Build
   Step**. The build reads the question bank and artwork one level up.
4. Framework preset: Astro. Node.js version: 24.x.
5. Add the environment variable `SITE_URL` (for example `https://your-domain.au`, no trailing slash) for
   Production, add the domain to the project, and redeploy.

Vercel's Hobby plan is limited to non-commercial use. Check that this site qualifies.

## When search engines can index it

Every page is `noindex` until all three are true:

- `SITE_URL` is set,
- the deployment is Vercel **production**, and
- `verifiedAgainstBooklet` in `src/data/featured.json` holds the date the web questions and booklet facts in
  the guides were checked.

After launch, verify the domain in Google Search Console and submit `/sitemap-index.xml`.

## Content rules

- `src/data/featured.json` chooses the questions shown on the web (values 18, people 14, beliefs 12,
  government 16). Only these reach the browser. The build fails if an ID is missing or not approved.
- The app's per-option "incorrect" explanations are not published.
- Re-verify the new text whenever you add a question or change a guide, and update each guide's `checked`
  date in `src/lib/guides.ts`.
- Keep the unofficial disclaimer and the CC BY 4.0 attribution. No pass guarantees or invented reviews,
  ratings or download numbers.

## Useful addresses

`/get/` sends phones straight to their app store. Use it on flyers and QR codes. It is never indexed.
