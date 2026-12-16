# Fitness Today (Astro)

## Run on your computer
    npm install
    npm run dev        # open http://localhost:4321

## Add an article
Create a file in `src/content/blog/`. The file name becomes the URL:
`how-to-fix-lower-back-pain-when-planking.md` -> `/2026/12/how-to-fix-lower-back-pain-when-planking.html`

    ---
    title: "Your title"
    description: "One or two sentences for Google"
    date: 2026-12-14
    category: "Full Body Workouts"
    ---
    Article text in Markdown...

Images: put files in `public/images/` and use `![alt](/images/photo.jpg)`.

## Deploy (Cloudflare Pages)
1. Push this folder to a GitHub repo.
2. Cloudflare dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git.
3. Framework preset: Astro. Build command: `npm run build`. Output directory: `dist`.
4. After the first deploy, change `site` in `astro.config.mjs` and the Sitemap line in `public/robots.txt` to your real address.
