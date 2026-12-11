# BIS choose-your-story: with learning analytics

Two versions of the app, in one folder:

| Page | Who it's for | What it records |
|---|---|---|
| `index.html` | Everyone: posters, QR codes, social links | Anonymous: views, watch time, path chosen, clicks, how far people scroll on the end screen. No cookies, no names, nothing stored on the phone. |
| `research.html` | Workshops (students, careers teachers, open days) | Only after the information sheet and consent: the same events plus a workshop code, a participant code, role, age group and six short questions (two before, four after). |

Everything goes into one Google Sheet: everyday visits to the **Events** tab, research participants to the **Research** tab.

## 1. Set up the Google Sheet (10 minutes)

1. Create a new Google Sheet, e.g. "BIS story analytics".
2. **Extensions → Apps Script**. Delete what's there, paste in everything from `Code.gs`, and save.
3. In the function menu pick **setup** and press **Run** (approve the permissions it asks for). The Events and Research tabs appear.
4. **Deploy → New deployment → Web app**. Set **Execute as: Me** and **Who has access: Anyone**. Deploy and copy the **Web app URL** (it ends in `/exec`).
5. Open `config.js` and paste that URL between the quotes after `ENDPOINT:`.

Until `ENDPOINT` is filled in, both pages work normally and send nothing.

## 2. Put it online (GitHub Pages, free)

1. Create a public GitHub repository, e.g. `bis-story`.
2. **Add file → Upload files**, drag in everything in this folder (not `Code.gs` or this README if you'd rather not), and commit.
3. **Settings → Pages → Branch: main / root → Save**. After a minute the app is at `https://<your-username>.github.io/bis-story/`.

MTU web hosting works the same way: upload the folder as it is.

## 3. QR codes for posters

Add `?src=` to the link so the sheet shows where each visit came from, e.g.
`https://<your-username>.github.io/bis-story/?src=poster-stmarys` or `?src=careers-fair-2027`.
Without it, the sheet records the referring site (e.g. `instagram.com`) or `direct`.

## 4. Running a research workshop

1. When you have the ethics reference, open `config.js`: set `RESEARCH_ENABLED: true`, enter `ETHICS_REF` and `CONTACT_EMAIL`. Until then the research page shows "Test mode" and records nothing.
2. Give each participant a card with a **participant code** (e.g. P01–P30) and tell the room the **workshop code** (e.g. `CORK-W1`). Keep the list of who had which card separately, and only if your approval needs it for withdrawals.
3. Under-18s pick "my parent or guardian has signed the consent form" only if you have their form. Those without one can still watch, but nothing is recorded.
4. Share `https://<your-username>.github.io/bis-story/research.html` (it's hidden from search engines).

## What lands in the sheet

One row per event, with these columns: `received, mode, session, workshop, participant, role, age, src, device, event, label, video, value, watched_s, seconds_in, detail`.

| event | label / value | Tells you |
|---|---|---|
| `page_open` | | A visit started |
| `click` | `press_start`, `choose_tech`, `choose_business`, `try_other_path`, `watch_again`, `home`, `mute`/`unmute`, `find_out_more_card`, `social_youtube`, `social_instagram`, `social_tiktok`, `rail_mtu`, `rail_playlist` | What people clicked, and which video was on screen then |
| `video_progress` | value 25 / 50 / 75 | Share of each video actually watched (not skipped to) |
| `video_complete` | `watched_s` | Finished a video, and the seconds actually watched |
| `screen` | `choose` / `end` | Reached the choice or the end screen |
| `end_scroll` | value 25–100 | How far down the end screen they scrolled (CAO points, core skills, links) |
| `visit_summary` | label = furthest step; `watched_s`; `detail` = seconds per video | One line per visit, sent when the page is closed or put in the background |
| `survey_pre`, `survey_post` | `detail` holds the answers | Research only: knowledge and interest before and after, path preferred, one word |

`session` is a random id for one page load, so you can group a visit's rows. It isn't stored on the device, so a returning visitor looks like a new one.

A pivot table on `event` + `label` gives most of what you'll want (e.g. Tech vs Business choices, find-out-more clicks per 100 visits). For the research tab, compare `survey_pre` with `survey_post` per participant code.

## Good to know

- The Web app URL is visible in the page, so anyone could post to it. The script only accepts the event names above, shortens every field and blocks spreadsheet formulas, so the worst case is junk rows.
- The data sits in your Google account. Check with MTU's data protection officer whether a Microsoft 365 location is preferred, particularly for the research data.
- Browsers sending Global Privacy Control aren't tracked on the everyday page.
- `visit_summary` is sent as people leave. A few browsers drop it when a tab is killed, so counts from `click` and `video_complete` are the more reliable ones.
