/**
 * BIS choose-your-story: receives analytics events from the app and writes them to this Google Sheet.
 * Everyday visits go to the "Events" tab, research participants to the "Research" tab.
 * Paste this into Extensions > Apps Script of a new Google Sheet, then deploy it as a web app
 * (see README.md). It keeps no IP addresses or browser details beyond the coarse device type the app sends.
 */
const COLUMNS = ['received', 'mode', 'session', 'workshop', 'participant', 'role', 'age', 'src', 'device',
                 'event', 'label', 'video', 'value', 'watched_s', 'seconds_in', 'detail'];
const EVENTS = ['page_open', 'screen', 'click', 'video_progress', 'video_complete', 'end_scroll', 'visit_summary',
                'consent_given', 'survey_pre', 'survey_post', 'survey_post_skipped'];

function doPost(e) {
  try {
    const p = JSON.parse(e.postData.contents);
    const mode = p.mode === 'research' ? 'research' : 'public';
    const sheet = tab_(mode === 'research' ? 'Research' : 'Events');
    const s = (x, n) => String(x == null ? '' : x).replace(/[\r\n\t]/g, ' ').slice(0, n || 60);
    const clean = x => { const t = s(x, 500); return /^[=+\-@]/.test(t) ? "'" + t : t; }; // no spreadsheet formulas
    const rows = (Array.isArray(p.events) ? p.events : []).slice(0, 200)
      .filter(ev => EVENTS.indexOf(ev.ev) >= 0)
      .map(ev => [new Date(), mode, s(p.session, 20),
        mode === 'research' ? s(p.workshop, 12) : '', mode === 'research' ? s(p.participant, 12) : '',
        mode === 'research' ? s(p.role, 12) : '', mode === 'research' ? s(p.age, 12) : '',
        clean(p.src), s(p.device, 20), ev.ev, clean(ev.label), s(ev.video, 20),
        typeof ev.value === 'number' ? ev.value : '', typeof ev.watched_s === 'number' ? ev.watched_s : '',
        typeof ev.t === 'number' ? ev.t : '', clean(ev.detail)]);
    if (rows.length) {
      const lock = LockService.getScriptLock();   // several phones may post at the same moment
      lock.waitLock(10000);
      try { sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, COLUMNS.length).setValues(rows); }
      finally { lock.releaseLock(); }
    }
    return ContentService.createTextOutput('ok');
  } catch (err) {
    return ContentService.createTextOutput('error');
  }
}

function tab_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(COLUMNS);
    sh.setFrozenRows(1);
  }
  return sh;
}

/** Run once from the editor to create both tabs with headings. */
function setup() { tab_('Events'); tab_('Research'); }
