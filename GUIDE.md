# Culfest Find My Photos: setup guide

Students scan their face and download every fest photo they appear in, in full quality.
Face matching runs on the student's own phone. No face is ever uploaded anywhere.

**Where things are stored**

| What | Where | Size for ~4,000 photos |
|---|---|---|
| Full-quality photos | Committee Google Drive | whatever your photos are (Drive has 220 GB) |
| Small previews + the face list | This GitHub repository (`public/photos`) | about 85 MB |
| The two face models | jsDelivr (free) with a copy in this repo | 16 MB, downloaded once per phone |

---

## Part 1: Put the website online (once)

You need: a GitHub account, [GitHub Desktop](https://desktop.github.com/), and this folder.

1. **Create the repository.** Open GitHub Desktop → *File → Add local repository…* → choose the
   `culfest-find-my-photos` folder. When it says "this directory does not appear to be a Git
   repository", click **create a repository** → name it (for example `culfest-photos-2026`) →
   **Create repository**.
2. **Publish it.** Click **Publish repository**. Untick *Keep this code private* (GitHub Pages
   is free only for public repos) → **Publish**.
   > Use GitHub Desktop, not the GitHub website's "upload files". The website upload skips the
   > hidden `.github` folder, and without it the site never builds.
3. **Turn on Pages.** On github.com open the repo → **Settings → Pages** →
   *Build and deployment → Source*: **GitHub Actions**. (Not "Deploy from a branch".)
4. **Wait about 2 minutes.** Open the **Actions** tab: the "Deploy to GitHub Pages" run should get
   a green tick. If it stays yellow for a while, refresh. If it shows a red ✗, open it and read the
   last red line (and see *Troubleshooting* below).
5. **Open your site:** `https://YOUR-GITHUB-NAME.github.io/culfest-photos-2026/`
   Until you add photos it says "Photos coming soon". That's expected.
6. **Face models from jsDelivr (already set).** Every student's phone downloads 16 MB of face models
   once. jsDelivr serves them free, which keeps your site well inside GitHub's 100 GB/month limit.
   `MODELS_CDN` in `public/config.js` is already set for the account **PixelGokhale** and the repo
   name **culfest-photos-2026**. If you use another account or repo name, change those two parts:
     ```js
     MODELS_CDN: 'https://cdn.jsdelivr.net/gh/YOUR-GITHUB-NAME/YOUR-REPO@main/public/models/',
     ```
   If jsDelivr is ever down (or the name is wrong), the site quietly uses its own copy, so nothing breaks.

Every later change (a config edit, new photos) rebuilds the site automatically. The **Actions** tab
shows the progress.

---

## Part 2: Connect Google Drive (once)

This lets the site show and download full-quality photos straight from the committee Drive.
Do this **on the committee Google account** (the one with 220 GB free).

1. Go to <https://script.google.com> → **New project**. Delete everything in the editor.
2. Open `apps-script/photos-api.gs` from this folder, copy all of it, and paste it in.
   Click 💾 Save and name it `Culfest photos`.
3. **In the Apps Script editor only**, find `const ADMIN_PIN = '';` near the top and type your
   **Admin portal PIN** between the quotes. 💾 Save.
   ⚠ Never put the real PIN in the copy of `photos-api.gs` on GitHub: the repo is public.
4. **Deploy → New deployment** → ⚙ next to "Select type" → **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - **Deploy** → **Authorize access**. Pick the committee account → *Advanced* →
     *Go to Culfest photos (unsafe)* → **Allow**. (Google says "unsafe" for every
     script it hasn't reviewed. This one only *reads* photos in folders you've already shared.)
5. Copy the **Web app URL** (it ends in `/exec`).
6. On github.com edit `public/config.js` and paste it:
   ```js
   PHOTOS_API_URL: 'https://script.google.com/macros/s/AKfy.../exec',
   ```
   Commit. Paste the same URL in the Admin portal too (Part 2b).

The script does three jobs: it keeps the settings you change in the **Admin portal's 📸 Photos tab**
(Drive folders, site open/closed), the indexer uses it to find each photo on Drive, and the website
uses it so **"Download all"** can zip the **original full-quality files**. (A single photo's
⬇ Download goes straight to Drive's original file.)

**Updating the script later:** paste the new code → 💾 Save → **Deploy → Manage deployments** → ✎ →
*Version:* **New version** → **Deploy**. The `/exec` URL stays the same, so config.js doesn't change.

**Drive folder layout (suggested)**

```
Culfest 2026 Photos/          ← share this: Anyone with the link → Viewer
  Day 1/                      ← all of Day 1's photos, no sorting needed
  Day 2/
  Day 3/
```

Photos are sorted **by day only**. You don't need event folders. (If photographers upload into
sub-folders inside a day folder, that's fine too: they are all read as that day.)

Every folder you index must be shared as **Anyone with the link → Viewer**. Sharing the top folder
covers everything inside it. The script refuses unshared folders, so private photos can't leak by mistake.

---

## Part 2b: Control it from the Admin portal (once)

The fest Admin portal (`CULFEST-portal` repo) gets a **📸 Photos** tab. Its two files come
separately (folder `2 - add to CULFEST-portal`), not in this repo.

1. In the **CULFEST-portal** repo, replace `portal.html` with the new one.
2. In the portal's `config.js` fill in these two lines (the new `config.js` shows where they go;
   if your live `config.js` has changed since, just add the `PHOTOS_API_URL` line by hand):
   ```js
   PHOTOS_URL: 'https://YOUR-NAME.github.io/YOUR-PHOTO-REPO/',
   PHOTOS_API_URL: 'https://script.google.com/macros/s/AKfy.../exec',   // same URL as Part 2
   ```
3. Commit and push. Log in to the portal → **📸 Photos**.

What the tab does:

- **Links:** the photo site and Photo Indexer links, Copy, and a **QR code** you can download for posters.
- **Live numbers:** photos, faces found, days, how many are full quality on Drive, last update.
- **Photo site switch:** **Open** or **Closed**, plus an optional message shown on the site
  (for example "Day 2 photos are being added tonight"). Changes show on the site within a minute.
- **Drive folder for each day:** one row each for Day 1, Day 2 and Day 3. Paste each day's Drive
  folder link → **Save & check folders**. The Status column says ✔ (folder name),
  *Not shared* or *Not a Drive folder link*. **Indexed** shows how many of that day's photos are live.

The portal's PIN is checked by the photos script (`ADMIN_PIN` in Part 2, step 3), so the two PINs
must be the same. Your portal's own Google script is not changed.

---

## Part 3: Add photos (after each day)

You need: a **laptop with Chrome or Edge**, the photos on that laptop, and the same photos
uploaded to Drive.

1. **Upload the photos to Drive** into that day's folder (for example `Day 1`).
   Keep the original file names. Don't rename them.
2. **Get the repo on the laptop.** In GitHub Desktop: *File → Clone repository* (first time),
   then **Fetch origin / Pull** so you have the newest index. *Always pull first.* Two people indexing
   from out-of-date copies will overwrite each other's work.
3. Open **`https://YOUR-SITE/indexer.html`** in Chrome or Edge.
4. **Step 1, Choose the output folder:** click **Choose "photos" folder** and pick
   `public/photos` inside your cloned repo. It says how many photos are already indexed.
5. **Step 2, Add fest photos:** click **📸 Use a day's folder from the Admin portal**, type the admin
   PIN once, and pick the day. The Day and Drive link fill in by themselves.
   (Or choose the **Day** and paste the day's Drive folder link by hand.)
   - *Google Drive folder link:* the Drive folder you uploaded these photos to.
     The indexer matches each local photo to its Drive copy by file name and size.
   - **Select photos** (or **Select a whole folder**) on your laptop.
6. **Step 3, Index:** click **Start indexing**. The laptop finds every face.
   This takes about 1–3 s a photo, so 1,000 photos take about 20–50 minutes. You can pause.
   Photos that are already indexed are skipped, so running a folder twice is safe.
   Each photo shows "· Drive" when its Drive copy was found. If a photo has no Drive match, a
   compressed copy goes on GitHub instead, so the site still works.
7. **Step 4, Upload to GitHub:** GitHub Desktop now shows the new files. Write a summary
   ("Day 1 photos") → **Commit to main** → **Push origin**. The site updates in about 2 minutes.

Repeat for each day. A big day can be done in batches (for example 300–500 photos at a time,
pushing after each): already-indexed photos are skipped, so you never redo work.

**Phone or Firefox / Safari?** Without folder access, the indexer switches to *download mode*.
It reads the current index from the website, adds your photos, and downloads a ZIP. Unzip it into
`public/photos` (replace files when asked), then commit and push. Only do this when nobody else
is indexing at the same time.

---

## Part 4: Before you announce it

- Open the site on **your own phone**, tap **Scan my face**, and allow the camera. You should get
  results.
- Open a result and tap **⬇ Download**: you should get the original file from Drive (same size as the
  camera file). Then try **Download all** and check that the photos in the zip are full size.
- Share the link (or a QR code to it) on the fest site, Instagram and at the venue.

---

## Settings (`public/config.js`)

Edit on github.com with ✎. No rebuild knowledge needed. Keep every `'` and `,`.

| Setting | What it does |
|---|---|
| `NAME`, `DATES`, `COLLEGE_NAME`, … | Text shown on the site |
| `PHOTOS_API_URL` | Part 2 (portal settings, indexer, full-quality "Download all") |
| `MODELS_CDN` | Part 1, step 6 |
| `FACE_MATCH.strict` | Strangers showing up → raise to `0.40`. Own photos missed → lower to `0.32` |
| `FACE_MATCH.maybe` | Lower bound for the "Might be you" section |
| `DAYS` | Choices in the indexer's Day box |
| `COLORS` | Background, maroon and gold |

## Removing a photo

1. On your laptop, open `public/photos/index.json` in Notepad and search (Ctrl+F) for the photo's
   original file name, for example `IMG_4021.JPG`. Next to it is `"f":"p00731.jpg"`.
2. Delete `public/photos/thumbs/p00731.jpg`, and `public/photos/p00731.jpg` if it exists.
   Also delete or unshare the Drive file.
3. Commit and push. The site hides any photo whose preview is missing.

## Troubleshooting

| Problem | Fix |
|---|---|
| Site is blank | A missing `'` or `,` in `config.js`. Undo your last edit (History on github.com). |
| Actions run failed | Open it and read the red line. The usual cause is Pages Source not set to *GitHub Actions*. |
| "Photos coming soon" after indexing | You didn't push, or the Actions run hasn't finished yet. |
| Indexer: "folder is not shared" | In Drive: Share → General access → *Anyone with the link* → Viewer. |
| Indexer: photos not linked to Drive | File names or sizes differ (renamed, or compressed by WhatsApp, for example). Upload the originals. |
| Camera won't open | Phone settings → browser → allow Camera. If it still fails, the scan screen offers **Use a photo instead**. |
| First scan is slow | Normal: 16 MB of models download once. After that, scans start in seconds. |
| ⬇ Download doesn't work | The Drive file was deleted or unshared, or Google is busy. The preview still shows. |
| "Download all" says some photos are smaller copies | `PHOTOS_API_URL` is empty or the script wasn't redeployed after an update (Part 2). |
| Portal 📸 Photos: "Set ADMIN_PIN…" or "Wrong admin PIN" | Type the portal PIN in `ADMIN_PIN` in the Apps Script editor, then deploy a **new version** (Part 2). |
| Portal 📸 Photos: "Could not reach the photos Google script" | `PHOTOS_API_URL` in the portal's `config.js` is empty or wrong, or "Who has access" isn't *Anyone*. |
| Site says "Photo search isn't open right now" | Someone set the switch to **Closed** in the portal. Set it to **Open** → Save. |
| "Download all" saves several zip files | Normal for big sets: zips are split at about 150 MB so phones don't run out of memory. |

## Limits (checked with a 4,000-photo test)

- 4,000 photos / 10,000 faces: the face list is 680 KB + 5 MB, and matching takes about 1 s on a laptop
  (a few seconds on an older phone).
- GitHub repo: keep under 1 GB. With Drive storage, 4,000 photos is about 85 MB.
- GitHub Pages traffic: 100 GB/month (soft limit). With `MODELS_CDN` set, a student's first visit
  costs about 8 MB, so that is roughly 12,000 first-time visitors a month. Returning visits cost almost nothing.
- Pages is static hosting on GitHub's network, so a traffic spike can't "crash" it. There is no server
  to overload.

## Editing the design (optional, for developers)

```
npm install
npm run dev        # live preview at http://localhost:5173
npm run build      # what GitHub Actions runs
```

- `src/components/`: page sections. `src/reactbits/`: animation components from
  [React Bits](https://reactbits.dev). GSAP drives the scroll and count-up animations.
- `public/config.js` and `public/face-engine.js` are loaded as plain scripts, so config edits
  need no rebuild.
