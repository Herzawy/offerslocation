# Deploy for free (Render) + read your visit data

## A. Put the code on GitHub (one time)
1. Create a free account at https://github.com (if you don't have one).
2. Make a new **empty** repository, e.g. `offerslocation` (Private is fine).
3. Upload this whole folder to it. Easiest with no tools:
   on the new repo page click **"uploading an existing file"** and drag in
   every file/folder here (index.html, styles.css, app.js, config.js,
   render.yaml, and the `server` folder).

## B. Deploy on Render (free)
1. Create a free account at https://render.com — sign in with GitHub.
2. Click **New +  ->  Blueprint**.
3. Pick your `offerslocation` repo. Render reads `render.yaml` and sets
   everything up (Node, build, start, and a random ADMIN_TOKEN).
4. Click **Apply / Create**. Wait for the build to finish.
5. You get a public HTTPS URL like `https://offerslocation.onrender.com`.

## C. Finish the WhatsApp preview
1. Open `index.html`, find the line with `og:url` and replace
   `https://REPLACE-WITH-YOUR-DEPLOYED-URL` with your real Render URL.
2. Commit that change (edit the file on GitHub, Render redeploys itself).
3. Test the preview: https://developers.facebook.com/tools/debug/
   paste your URL, click "Scrape Again", then paste the link in WhatsApp.
   (WhatsApp caches previews; use a fresh URL or wait if it looks stale.)

## D. Read your visit data later
Your admin password is the `ADMIN_TOKEN` value:
Render dashboard -> your service -> **Environment** -> copy `ADMIN_TOKEN`.

Then open in a browser (replace URL and TOKEN):
- All visits:  `https://YOUR-URL.onrender.com/api/visits?token=TOKEN`
- Summary:     `https://YOUR-URL.onrender.com/api/stats?token=TOKEN`

## Important limits on the free plan
- **The service sleeps after ~15 min idle.** The first visit after that
  takes ~30–50s to wake up.
- **No permanent disk.** `visits.jsonl` is wiped on every redeploy and can
  be lost on restarts — so the data is NOT durable. Read it while the
  service is up, or ask to switch storage to a free database if you need
  the records to survive restarts.
