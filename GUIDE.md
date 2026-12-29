# Culfest Find My Photos: setup guide

Students scan their face and download every fest photo they appear in, in full quality.
Face matching runs on the student's own phone. No face is ever uploaded anywhere.

**Where things are stored**

| What | Where | Size for ~4,000 photos |
|---|---|---|
| Full-quality photos | Committee Google Drive | whatever your photos are (Drive has 220 GB) |
| Small previews + the face list | This GitHub repository (`public/photos`), saved by the Photo Indexer | about 85 MB |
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
If Google asks you to **authorize** again (version 3 also reads photos for the indexer), allow it as in step 4.
Keep your `ADMIN_PIN` line when you paste new code.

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
- **Live numbers:** photos, faces found, days & galleries, how many are full quality on Drive, last update.
- **Photo site switch:** **Open** or **Closed**, plus an optional message shown on the site
  (for example "Day 2 photos are being added tonight"). Changes show on the site within a minute.
- **Drive folder for each day and sub-gallery:** one row each for Day 1, Day 2 and Day 3. Under
  **Artistic Memories** and **Precious Moments**, one row per **sub-gallery** (Fine Arts, Rangoli, Mime, Awards…):
  type its name and paste its own Drive folder link. **+ Add sub-gallery** adds a row, ✕ removes one.
  Then **Save & check folders**. The Status column says ✔ (folder name), *Not shared* or *Not a Drive folder
  link*. **Indexed** shows how many of those photos are live.

The portal's PIN is checked by the photos script (`ADMIN_PIN` in Part 2, step 3), so the two PINs
must be the same. Your portal's own Google script is not changed.

---

## Part 3: Add photos (after each day)

Everything happens from Google Drive. Nothing to select on the laptop, no GitHub Desktop.
You need a laptop or desktop with any modern browser (Chrome, Edge, Brave…), kept awake while it runs.

**Once per laptop: make a GitHub token** so the indexer can save to this repo.
1. Signed in to GitHub, open <https://github.com/settings/personal-access-tokens/new>.
2. Token name `Photo Indexer`, expiration **90 days** (or until after the fest).
3. *Repository access*: **Only select repositories** → `culfest-photos-2026`.
4. *Permissions → Repository permissions* → **Contents: Read and write**. Nothing else.
5. **Generate token** and copy it (starts with `github_pat_`). It's like a password: don't share it.

**Galleries (Artistic Memories, Precious Moments).** Photos without faces (rangoli, mehndi, fine arts, mime)
and the award ceremony are shown in galleries that everyone can browse without a face scan. The main page
shows each gallery with one card per sub-gallery (Fine Arts, Mime…); tapping a card opens it.
Each sub-gallery has its own Drive folder (saved in the portal). Index each one like a day: in step 4 pick it
from the portal list (for example *Artistic Memories · Mime*), or choose the gallery, type the sub-gallery
name and paste its folder link. **Gallery photos are not part of the face scan**: a scan only searches the
day folders (Part 1, Part 2…), and students open the galleries to see the art and award photos. The indexer
doesn't scan faces in gallery folders either (it only makes the previews), so galleries index much faster.
Gallery photos indexed before this still carry faces: running their folder again removes them (no download).
Visitors never see the day names; their results are one set of photos.
To rename a gallery or add one, change `GALLERIES` in the photo site's `config.js` **and** `PHOTO_GALLERIES`
in the portal's `config.js` (both lists must have the same names).

**Every day:**
1. **Upload the day's photos** into that day's Drive folder (for example `Day 1`). Sub-folders are fine.
2. Open **`https://YOUR-SITE/indexer.html`** (the portal's 📸 Photos tab has an *Open* button).
3. **Step 1:** paste the token → **Connect** (only the first time; the browser remembers it).
   It says how many photos are already on the website.
4. **Step 2:** **📸 Use a folder from the Admin portal** → admin PIN → pick the day (or *gallery · sub-gallery*).
   (Or choose the Day and paste the Drive folder link.)
5. **Step 3:** **Start**. It reads each photo from Drive, finds the faces, and saves to the website
   every 200 photos and at the end. About 1–3 s a photo: 1,000 photos take about 20–50 minutes.
   You can **Pause** any time; what's done is saved.
6. About 2 minutes after each save, students can find those photos.

Photos already on the website are skipped, so after more photos are added to Drive, just run the day
again. A photo that couldn't be read is listed in red and tried again on the next run.
Only run **one indexer at a time**. If two run together, the second one stops with a message
instead of overwriting the first.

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
| `GITHUB_REPO` | The repo the indexer saves to (`owner/name`). Already set. |
| `MODELS_CDN` | Part 1, step 6 |
| `FACE_MATCH.sure` | Score at which a photo is "yours" (0.45). Strangers showing up → `0.48`. Own photos missed → `0.42` |
| `FACE_MATCH.low` / `link` / `anchor` | Borderline photos (0.36–0.45) are shown only if that face also looks like one of your clear photos. Leave as they are unless asked |
| `DAYS` | Choices in the indexer's Day box |
| `GALLERIES` | The browse-only sections (name + one-line description). Names must match the portal. |
| `COLORS` | Background, maroon and gold |

## Removing a photo (when someone asks)

Every photo on the website shows a **Photo #** at the top when it is opened (for example *Photo #457*).
Ask the student for that number.

1. Open the Photo Indexer and press **Connect**.
2. In **🗑 Remove a photo**, type the number (several: `457, 892`) or part of the file name, press **Find**.
3. Check the preview, untick any that should stay, press **Remove selected** and confirm.

About 2 minutes later the photo, its faces and its preview are gone from the website (search results,
galleries, downloads). Google Drive is not touched, and indexing that folder again does **not** bring
it back, not even after *Start over*. If you also want the Drive copy gone, delete it in Drive yourself.
To undo, open **Removed photos** and press **Put back**; it comes back (with a new Photo #) the next
time its folder is indexed. Photo numbers are never reused.
Don't remove photos while another laptop is indexing: its next save is refused (safely) and it has to
reload and press Start again.

**One indexer at a time.** If the indexer is open in two tabs of the same browser, both show a warning;
while one tab is indexing, removing or resetting, the other can't start, and an idle tab refreshes itself
whenever another tab saves. Other laptops can't be seen: if two laptops index at once, the second save is
refused ("changed by someone else"); nothing is lost, just reload that page and press Start again.

## Starting over (removing the test photos)

In the Photo Indexer, after **Connect**, the red box at the bottom is **Remove all photos…**. Type
`RESET` to confirm. It removes every photo, face and preview (all days and galleries) from the website
in one save. Google Drive and the folder links in the Admin portal are not touched. The website is
empty about 2 minutes later; then index each folder again (step 2 → **Start**).

The removed photos stay in the repo's history on GitHub, so a reset can be undone there
(the commit is called "Photos: start over…"). Don't press it while another laptop is indexing.

## Troubleshooting

| Problem | Fix |
|---|---|
| Site is blank | A missing `'` or `,` in `config.js`. Undo your last edit (History on github.com). |
| Actions run failed | Open it and read the red line. The usual cause is Pages Source not set to *GitHub Actions*. |
| "Photos coming soon" after indexing | The Actions run hasn't finished yet (about 2 minutes after each save). |
| Indexer: "folder is private" | In Drive: Share → General access → *Anyone with the link* → Viewer. |
| Indexer: "GitHub did not accept the token" | The token expired or was mistyped. Make a new one (Part 3) and Connect again. |
| Indexer: "GitHub refused…" / "can't find" | The token doesn't have **Contents: Read and write** on `culfest-photos-2026`. Make a new one. |
| Indexer: "photo list was changed by someone else" | Two indexers ran at once. Reload the page and press Start again. |
| Indexer: a photo "could not be read" | Google was busy, or the file isn't a photo. Press Start again later; it retries only the missing ones. |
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
