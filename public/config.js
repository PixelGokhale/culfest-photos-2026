// =====================================================================
//  Settings for the Culfest "Find My Photos" website.
//  You can edit this file directly on GitHub (✏ button): no rebuild needed.
//  Keep every ' quote and , comma. If the page goes blank, one is missing.
// =====================================================================
window.FEST = {
  /* ---------- Basic details (same as the main Culfest portal) ---------- */
  NAME:         'Culfest 2026',
  SUBTITLE:     'समन्वय',
  TAGLINE:      'Inter University Cultural Festival',
  DATES:        '21 – 23 December 2026',
  COLLEGE_NAME: "St. Xavier's College (Autonomous), Ahmedabad",   // double quotes because of the apostrophe
  ORGANISER:    'Organised by the Extra Curricular Committee (ECC)',
  CREDIT:       'Gokhale Rohan',              // footer: "Designed & Developed by ..."

  LOGO:         'images/fest-logo.png',
  COLLEGE_LOGO: 'images/college-logo.png',

  PHOTO_NOTE: 'Photos were taken at Culfest 2026. To get a photo removed, contact the ECC.',

  /* ---------- Google Drive photo storage (see GUIDE.md, Part 2) ----------
     The Web app URL of apps-script/photos-api.gs (ends in /exec). Paste the same URL as
     PHOTOS_API_URL in the Admin portal's config.js: the portal's 📸 Photos tab then controls
     the Drive folders and opens/closes this site.
     The Photo Indexer uses it to find photos on Drive, and the website uses it to put
     the original full-quality files into "Download all". */
  PHOTOS_API_URL: 'https://script.google.com/macros/s/AKfycbziN84x-N3-tTHbR4I8hWw3TRLGb-OiXzny3M40kRs9b28j1ZXxZu8Qmy407ALc04iqmQ/exec',

  /* ---------- Where the Photo Indexer saves the face list (this repo: owner/name) ---------- */
  GITHUB_REPO: 'PixelGokhale/culfest-photos-2026',

  /* ---------- Faster model downloads (see GUIDE.md, Part 1, step 6) ----------
     Serves the two face models from the free jsDelivr network instead of GitHub,
     which keeps the site well inside GitHub's monthly traffic limit.
     Format: 'https://cdn.jsdelivr.net/gh/YOUR-GITHUB-NAME/YOUR-REPO@main/public/models/'
     If it ever fails, the site falls back to its own copy automatically. */
  MODELS_CDN: 'https://cdn.jsdelivr.net/gh/PixelGokhale/culfest-photos-2026@main/public/models/',

  /* ---------- Face matching (tuned on the real Culfest photos) ----------
     sure:   a photo scoring this much is "your photo".
     low:    photos between low and sure are shown only if that face also looks like (link) one of
             your clear photos (score >= anchor). Hard shots of you pass; look-alike strangers don't.
     Strangers' photos showing up?  raise sure (e.g. 0.48) or link (e.g. 0.65).
     Own photos being missed?       lower sure (e.g. 0.42). Change one number at a time. */
  FACE_MATCH: { sure: 0.45, low: 0.36, link: 0.60, anchor: 0.50 },

  COLORS: { background: '#f8f0e1', maroon: '#7a1c1f', gold: '#c9a15a' },

  /* ---------- Galleries anyone can browse, no face scan needed ----------
     Each has its own Drive folder (set in the Admin portal → 📸 Photos). Index it like a day by choosing
     the gallery in the Photo Indexer. The name here must match the name in the portal exactly. */
  GALLERIES: [
    { name: 'Artistic Memories', note: 'Rangoli, mehndi, fine arts and mime: the art of Culfest.' },
    { name: 'Precious Moments',  note: 'The award ceremony: every winner, every trophy.' }
  ],

  /* ---------- Fest days (photos are sorted by day; used by the Indexer) ---------- */
  DAYS: [
    { name: 'Day 1', date: '21 Dec' },
    { name: 'Day 2', date: '22 Dec' },
    { name: 'Day 3', date: '23 Dec' }
  ]
};
