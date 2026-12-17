# Deploy for free (Vercel + Neon) + read your visit data

The code is already on GitHub at `Herzawy/offerslocation`. Hosting is split:
- **Vercel** serves the site and runs the API (`/api/visits`, `/api/stats`) as
  serverless functions. Free, no credit card.
- **Neon** is the Postgres database that stores visits durably. Free, no card.

## A. Get your Neon connection string
You already have a Neon project (`divine-haze-43304383`).
1. Open https://console.neon.tech → that project.
2. Click **Connect** → copy the connection string. Prefer the **pooled**
   one (host contains `-pooler`). It looks like:
   `postgresql://USER:PASSWORD@ep-xxxx-pooler.REGION.aws.neon.tech/neondb?sslmode=require`
3. Keep it for step B. The app creates the `visits` table automatically.

## B. Deploy on Vercel
1. Sign up free at https://vercel.com → **Continue with GitHub** (no card).
2. **Add New… → Project** → import the `offerslocation` repo.
3. Framework preset: **Other** (leave build settings default — there is
   nothing to build; it just serves the static files + `/api` functions).
4. Expand **Environment Variables** and add two:
   - `DATABASE_URL` = the Neon string from step A
   - `ADMIN_TOKEN`  = a password you choose (used to read your data back)
5. Click **Deploy**. You get a URL like `https://offerslocation.vercel.app`.

## C. Finish the WhatsApp preview
Tell me the final Vercel URL and I'll set the `og:url` line in `index.html`
and push it, or do it yourself:
1. Edit `index.html`, replace `https://REPLACE-WITH-YOUR-DEPLOYED-URL`
   with your Vercel URL. Commit — Vercel redeploys automatically.
2. Test at https://developers.facebook.com/tools/debug/ → paste the URL →
   **Scrape Again**, then paste the link into WhatsApp.
   (WhatsApp caches previews, so test with the real final URL.)

## D. Read your visit data later
Use the `ADMIN_TOKEN` you set in step B4. In any browser:
- All visits:  `https://YOUR-URL.vercel.app/api/visits?token=YOUR_TOKEN`
- Summary:     `https://YOUR-URL.vercel.app/api/stats?token=YOUR_TOKEN`

## Notes
- Data is stored in Neon, so it is **durable** across deploys. Free tier is
  0.5 GB — plenty for visit logs.
- No "sleep" delay like Render; serverless functions wake in ~1s.
- `render.yaml` and the `server/` folder are left in the repo as an
  alternative always-on Node option; Vercel ignores them.

## Local development
Still works the old way (file storage, no DB needed):
`cd server && npm install && npm start` → http://localhost:3001
