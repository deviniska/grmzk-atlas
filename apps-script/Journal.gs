/**
 * GRMZK-1 — observation log and page texts for deviniska.com (GRMZK-1, journal, take part)
 *
 * GET <web app URL>?view=journal           -> JSON in English
 * GET <web app URL>?view=journal&lang=lv   -> in Latvian (lang=ru: Russian)
 * GET <web app URL>?view=journal&fresh=1   -> rebuilt right now (skips the 10-minute cache)
 *
 * Answer: { updated, lang, stages: [...], entries: [...], pages: {...}, photos: { grmzk1: [...], lab: [...] } }
 *
 * Tabs:
 *   Journal — Date | Stage | Show | Title (LV/EN/RU) | Text (LV/EN/RU) | Note
 *             only rows with Show = yes go to the site; an empty language cell falls back to EN, then LV
 *   Stages  — Stage | State | Title (LV/EN/RU) | Period (LV/EN/RU); the order of rows is the order on the site
 *   Pages   — Key | EN | RU | LV | Note; an empty RU / LV cell falls back to EN
 *
 * Photos: the folder JOURNAL_PHOTO_FOLDER_ID on Google Drive.
 *   A journal entry takes the files named by its date: 2026-09-23.jpg, then 2026-09-23b.jpg, 2026-09-23c.jpg ...
 *   (23.09.2026.jpg works too). The GRMZK-1 page takes grmzk1.jpg, grmzk1b.jpg ...; the take-part page lab.jpg ...
 *
 * Uses LANGS, CACHE_SECONDS and imageUrl_() from Code.gs.
 */

const JOURNAL_PHOTO_FOLDER_ID = '16d1Tqrgei7H6S642gYfPkev97thW2IOw'; // Google Drive: GRMZK Atlas photos / GRMZK-1 photos
const JOURNAL_SHEET = 'Journal';
const STAGES_SHEET = 'Stages';
const PAGES_SHEET = 'Pages';
const JOURNAL_STATES = ['sleeping', 'awakening', 'awakened'];

function journalGet_(p) {
  const fresh = p.fresh === '1';
  const asked = String(p.lang || '').toLowerCase();
  const lang = LANGS.indexOf(asked) >= 0 ? asked : 'en';
  const cache = CacheService.getScriptCache();
  let json = fresh ? null : cache.get('journal_' + lang);
  if (!json) {
    const photos = journalPhotos_();
    const stages = journalStages_(lang);
    const answer = {
      updated: new Date().toISOString(),
      lang: lang,
      stages: stages,
      entries: journalEntries_(lang, stages, photos),
      pages: journalPages_(lang),
      photos: { grmzk1: photos.grmzk1 || [], lab: photos.lab || [] }
    };
    json = JSON.stringify(answer);
    try { if (json.length < 95000) cache.put('journal_' + lang, json, CACHE_SECONDS); } catch (err) {}
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

// A tab as a list of objects keyed by the lower-case header: { 'date': ..., 'title (lv)': ... }
function journalRows_(name) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sheet) return [];
  const values = sheet.getDataRange().getValues();
  const head = values.shift().map(function (h) { return String(h || '').trim().toLowerCase(); });
  return values.map(function (r) {
    const row = {};
    head.forEach(function (h, i) { if (h) row[h] = r[i]; });
    return row;
  });
}

// "Title" in the asked language, then EN, then LV, then RU
function journalPick_(row, base, lang) {
  const order = [lang, 'en', 'lv', 'ru'];
  for (let i = 0; i < order.length; i++) {
    const v = String(row[base + ' (' + order[i] + ')'] || '').trim();
    if (v) return v;
  }
  return '';
}

function journalStages_(lang) {
  const list = [];
  journalRows_(STAGES_SHEET).forEach(function (r) {
    const code = String(r['stage'] || '').trim();
    if (!code) return;
    const state = String(r['state'] || '').trim().toLowerCase();
    list.push({
      code: code,
      state: JOURNAL_STATES.indexOf(state) >= 0 ? state : 'sleeping',
      title: journalPick_(r, 'title', lang),
      period: journalPick_(r, 'period', lang)
    });
  });
  return list;
}

function journalEntries_(lang, stages, photos) {
  const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  const order = {};
  stages.forEach(function (s, i) { order[s.code] = i; });
  const list = [];
  journalRows_(JOURNAL_SHEET).forEach(function (r, i) {
    if (String(r['show'] || '').trim().toLowerCase() !== 'yes') return;
    const text = journalPick_(r, 'text', lang);
    if (!text) return;
    const date = journalDate_(r['date'], tz);
    list.push({
      date: date,
      stage: String(r['stage'] || '').trim(),
      title: journalPick_(r, 'title', lang),
      text: text,
      photos: date ? (photos[date] || []) : [],
      row: i
    });
  });
  // by stage (the order of the Stages tab, unknown stages last), then by date; an entry without a date opens its stage
  list.sort(function (a, b) {
    const sa = a.stage in order ? order[a.stage] : 999, sb = b.stage in order ? order[b.stage] : 999;
    if (sa !== sb) return sa - sb;
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.row - b.row;
  });
  list.forEach(function (e) { delete e.row; });
  return list;
}

function journalPages_(lang) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PAGES_SHEET);
  const pages = {};
  if (!sheet) return pages;
  const rows = sheet.getDataRange().getValues();
  const head = rows[0].map(function (h) { return String(h || '').trim().toUpperCase(); });
  const en = head.indexOf('EN') >= 0 ? head.indexOf('EN') : 1;
  const own = head.indexOf(lang.toUpperCase());
  rows.slice(1).forEach(function (r) {
    const key = String(r[0] || '').trim().toLowerCase();
    if (!key) return;
    const text = String((own >= 0 && r[own]) || r[en] || '').trim();
    if (text) pages[key] = text;
  });
  return pages;
}

// 2026-09-23 from a date cell, "2026-09-23" or "23.09.2026"; '' when there is no date
function journalDate_(v, tz) {
  const pad = function (n) { return ('0' + n).slice(-2); };
  if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime())) {
    return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  }
  const s = String(v || '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
  m = s.match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})$/);
  if (m) return m[3] + '-' + pad(m[2]) + '-' + pad(m[1]);
  return '';
}

// Drive folder -> { '2026-09-23': [url, url], grmzk1: [url], lab: [url] }, files in letter order (none, a, b, c ...)
function journalPhotos_() {
  const found = {};
  if (!JOURNAL_PHOTO_FOLDER_ID) return {};
  const it = DriveApp.getFolderById(JOURNAL_PHOTO_FOLDER_ID).getFiles();
  while (it.hasNext()) {
    const file = it.next();
    if (file.isTrashed() || String(file.getMimeType()).indexOf('image/') !== 0) continue;
    let base = file.getName().replace(/\.[^.]+$/, '').trim().toLowerCase();
    const dmy = base.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(.*)$/);
    if (dmy) base = dmy[3] + '-' + ('0' + dmy[2]).slice(-2) + '-' + ('0' + dmy[1]).slice(-2) + dmy[4];
    const m = base.match(/^(\d{4}-\d{2}-\d{2}|grmzk1|lab)[\s_-]*([a-z])?$/);
    if (!m) continue;
    (found[m[1]] = found[m[1]] || []).push({ letter: m[2] || '', id: file.getId() });
  }
  const index = {};
  Object.keys(found).forEach(function (k) {
    index[k] = found[k]
      .sort(function (a, b) { return a.letter < b.letter ? -1 : a.letter > b.letter ? 1 : 0; })
      .map(function (f) { return imageUrl_(f.id, 1600); });
  });
  return index;
}
