# Deploy for free (Render) + read your visit data

## A. Put the code on GitHub (one time)
1. Create a free account at https://github.com (if you don't have one).
2. Make a new **empty** repository, e.g. `offerslocation` (Private is fine).
3. Upload this whole folder to it. Easiest with no tools:
   on the new repo page click **"uploading an existing file"** and drag in
   every file/folder here (index.html, styles.css, app.js, config.js,
   render.yaml, and the `server` folder).

## A2. Create a free database (Neon) — so visit data survives restarts
1. Sign up free at https://neon.tech (no credit card). Sign in with GitHub.
2. Create a project (any name, nearest region). It makes a database for you.
3. On the project dashboard click **Connect** / **Connection string** and copy
   the **psql / connection string**. It looks like:
   `postgresql://USER:PASSWORD@ep-xxxx.region.aws.neon.tech/dbname?sslmode=require`
4. Keep this string — you paste it into Render in the next step.
   The app creates the `visits` table automatically on first start.

## B. Deploy on Render (free)
1. Create a free account at https://render.com — sign in with GitHub.
2. Click **New +  ->  Blueprint**.
3. Pick your `offerslocation` repo. Render reads `render.yaml` and sets
   everything up (Node, build, start, and a random ADMIN_TOKEN).
4. It will ask you for **DATABASE_URL** — paste the Neon connection string
   from step A2. (Leave it blank and it still runs, but data won't persist.)
5. Click **Apply / Create**. Wait for the build to finish.
6. You get a public HTTPS URL like `https://offerslocation.onrender.com`.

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
- With **DATABASE_URL** set (Neon), your visit data is **durable** — it
  survives restarts and redeploys. Neon's free tier is 0.5 GB, plenty for
  visit logs. Without it, the app falls back to a local file that resets.
