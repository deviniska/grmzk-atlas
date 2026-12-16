# GRMZK Atlas

Field register of the GRMZK research: a map of gromozekas, metal bodies of the industrial past
that outlived their work and stayed among people.

Live on deviniska.com/grmzk-atlas, embedded from this page with `?embed`, and on its own at grmzk.com.

## grmzk.com

Without `?embed` the page stands on its own in three languages (`grmzk.com`, `?lang=ru`, `?lang=lv`; the round switch stays on grmzk.com);
the first screen (title, controls, map, report button) is exactly one window high, the intro follows under the map
as wide as the map, then a small link to deviniska.com.
The title, the small line under it, the intro and the meta description come from the **Site** tab of the sheet
(columns `Key` · `EN` · `RU` · `LV` · `Note`; keys `title`, `kicker`, `intro`, `description`; each line of `intro` is a paragraph).
The web app sends them as `site` in the language asked for; an empty RU / LV cell falls back to EN, an empty EN cell or a missing tab keeps the text built into the page.
Changes show within 10 minutes (the web app cache); `<web app URL>?fresh=1` shows them at once.
Inside deviniska.com (`?embed`) the title and intro stay hidden; the round switch leads to the deviniska.com page of that language.

## How it works

- `index.html` is the whole site in one file: Leaflet, the land outline (Natural Earth via world-atlas)
  and the page code are inlined.
- The objects come from the **Atlas** tab of the GRMZK Google Sheet through a Google Apps Script
  web app (`apps-script/Code.gs`). Photos come from the *GRMZK Atlas photos* folder on Google Drive,
  named by code: `GRMZK-4` is the preview, `GRMZK-4a`, `GRMZK-4b`… are the photos.
- Reports sent with the form land on the **Reports** tab and arrive by email.

## Rebuilding index.html

```
cd src
npm install
DATA_URL="https://script.google.com/macros/s/…/exec" npm run live   # live data
npm run mockup                                                       # data from src/data.json, form sends nothing
```

## Previews

Each object can have a drawn preview: a simplified line drawing on the object's dominant colour.
`src/previews/gen.py` draws them (SVG, then PNG through `rsvg-convert`); the site uses the 256 px copies in `previews/`.
The map picks a preview in this order: a file named exactly `GRMZK-N` in the Drive photo folder, then `previews/GRMZK-N.png`, then the first photo.

## Languages

The page speaks English, Latvian and Russian: `?lang=lv`, `?lang=ru` (no parameter = English).
Interface texts live in the `I18N` dictionary in `src/template.html`.
Object texts come from the Atlas tab: columns `Name (RU)`, `Place (RU)`, `Location (RU)`, `Author (RU)`, `Size (RU)`, `Description (RU)` and the same with `(LV)`; an empty cell falls back to English.
On deviniska.com each language has its own page with the same embed code plus `&lang=..`; once those pages exist, set `PAGES_READY = true` so the round switch leads to them.

## Passport and Resonance

The map opens in **Passport** (Паспорт, Pase; called Archive before December 2026; inside the code it is still `archive`): neutral marks, the factual description (`Description`, `Description (RU)`, `Description (LV)`), author and size.
The switch in the row above the map (left of the legend, with the language circle on the right) turns on **Resonance** after a short calibration: states and their legend,
one dashed thread through every awakened object (links taken shortest first, at most two per object, no closed loops,
no distance limit, so it crosses oceans; computed once on real distances and drawn between the marks of the current zoom) and slow waves (awakened: round, 7 s; reborn: square, 8 s; fading: one faint dotted wave, 12 s; sleeping: none).
The card then shows the researchers' text from `Resonance (EN)`, `Resonance (RU)`, `Resonance (LV)`.
An empty Resonance cell falls back to English, then to the passport text.
**Contact established.** When the owners of an object answer the research group, put the date of the answer in the `Contact` column
(`2026-11-16`; the column is formatted as text, a real date cell works too). In Resonance the object then gets a small wine asterisk on its preview
(or on its group's number while its preview is not on screen), a line «Contact established: 16 November 2026» under the status in the card,
and the legend counts these objects. The Passport layer shows nothing of it. An empty cell shows nothing.

## Sheet layout (Atlas tab)

English first, then the translations, each block in the same order:

`Code · Name · Status · On map · Contact · Place · Location · Latitude · Longitude · Author · Size · Description · Resonance (EN) · Photo credits · Sources`,
then `Name (RU) … Description (RU) · Resonance (RU)`, then the same for `(LV)`. The script finds columns by their header, so columns can be
moved freely; an empty translated cell falls back to English. Photos come only from the Drive folder (files named `grmzk-N` + letter);
the old `Photo links`, `Photo refs` and `Grmzk index` columns were removed on 2026-11-27 (a full copy of the sheet before the cleanup is in Drive).
`?mode=resonance` opens the map straight in Resonance. Until the first switch, a wave runs from the switch every few seconds;
the browser remembers the first switch (`localStorage`).

## GRMZK-1 observation log: `journal/`

`journal/index.html` is the whole page in one file, no build step: grmzk.com/journal/ (`?lang=ru`, `?lang=lv`, `#2026-10-13` opens that entry).
The entries, periods and page texts come from the **Journal**, **Stages** and **Pages** tabs through the same web app, `?view=journal` (`apps-script/Journal.gs`);
only rows with `Show = yes` are sent. Photos come from the *GRMZK-1 photos* folder on Google Drive, named by the date of the entry: `2026-09-23.jpg`, then `2026-09-23b.jpg`.
Every entry hangs on the scale as a round preview of its photo: the stems have different lengths (`STEMS`) only so that large circles fit on a dense scale;
the ring around the circle is the state of the node. `FOCUS` says which place of the photo the circle shows; a new date that is not listed there gets the middle of its photo.
Nothing is open at first and the scale never moves. When the mouse pauses on a circle or a title, the circle grows into the empty left half, with the text of the entry under it,
and stays until another one is chosen; a click straightens it into the whole photo with its survey layer. On a narrow screen a tap opens it over the scale, a tap anywhere or a scroll puts it back.
The photos already carry the survey layer (grid, marks, data strip); the script that draws it is kept in the deviniska.com project (`photo-layer/`).

On deviniska.com the page is embedded with `?embed&lang=..` and reports its height, so the frame has no scroll of its own. The code of the Embed block:

```
<iframe id="grmzk" src="https://grmzk.com/journal/?embed&lang=ru" title="GRMZK-1" style="display:block;width:100%;height:2400px;border:0"></iframe>
<script>addEventListener('message',function(e){if(e.origin==='https://grmzk.com'&&e.data&&e.data.grmzkHeight)document.getElementById('grmzk').style.height=e.data.grmzkHeight+'px'})</script>
```

`LAB_READY` in the page turns on the link to "Take part in the research" once that page is published.
