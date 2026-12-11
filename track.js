/* BIS choose-your-story: learning analytics.
   Watches the app from the outside (clicks, the video element, which screen is showing) and sends
   small batches of events to a Google Apps Script web app that writes them to a Google Sheet.

   Everyday mode (index.html): anonymous. No cookies, nothing stored on the device, no names, no IP
   kept by the sheet. A random session id lives only in memory for this page load, so one visit's
   events can be grouped. Browsers sending Global Privacy Control are not tracked.
   Research mode (research.html): research.js turns sending on only after consent, and adds the
   workshop and participant codes the facilitator hands out. */
(function () {
  "use strict";
  const C = window.BIS_CONFIG || {};
  const MODE = document.documentElement.dataset.mode === "research" ? "research" : "public";
  const rnd = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).slice(0, 18);
  const SESSION = rnd();
  const T0 = performance.now();
  const qs = new URLSearchParams(location.search);
  // where the visit came from: ?src=poster-stmarys on a QR code, otherwise the referring site's domain
  const SRC = (qs.get("src") || (document.referrer ? new URL(document.referrer).hostname : "direct")).replace(/[^\w.\-]/g, "").slice(0, 40);
  const DEVICE = (matchMedia("(pointer:coarse)").matches ? "touch" : "mouse") + "-" + (innerWidth < 700 ? "narrow" : "wide");

  let allowed = MODE === "public" && !!C.ENDPOINT && C.PUBLIC_TRACKING !== false && !navigator.globalPrivacyControl;
  let who = { workshop: "", participant: "", role: "", age: "" };
  let queue = [];
  let furthest = "landing";
  const ORDER = ["landing", "started", "opening_done", "path_chosen", "path_done", "end_screen", "clicked_out"];
  const reach = s => { if (ORDER.indexOf(s) > ORDER.indexOf(furthest)) furthest = s; };

  function log(ev, extra) {
    const e = Object.assign({ ev, t: Math.round(performance.now() - T0) / 1000, at: new Date().toISOString() }, extra || {});
    queue.push(e);
    if (queue.length > 200) queue.shift();
  }
  function flush(final) {
    if (!allowed || !C.ENDPOINT || !queue.length) return;
    const body = JSON.stringify({ mode: MODE, session: SESSION, src: SRC, device: DEVICE, ...who, events: queue });
    queue = [];
    const blob = new Blob([body], { type: "text/plain" }); // text/plain keeps it a simple request
    if (!(navigator.sendBeacon && navigator.sendBeacon(C.ENDPOINT, blob)) && !final) {
      fetch(C.ENDPOINT, { method: "POST", body, mode: "no-cors", keepalive: true }).catch(() => {});
    }
  }
  setInterval(flush, 15000);

  // ---- video watch time: seconds actually played, per video, and how far through
  const v = document.getElementById("v");
  const W = {}; // name -> {watched, dur, marks:Set}
  let lastT = null;
  const vname = () => (v.currentSrc || v.src || "").split("/").pop().split("?")[0].replace(".mp4", "") || "none";
  const rec = () => (W[vname()] = W[vname()] || { watched: 0, dur: 0, marks: new Set() });
  v.addEventListener("timeupdate", () => {
    const r = rec(); r.dur = v.duration || r.dur;
    if (lastT != null && !v.paused) {
      const d = v.currentTime - lastT;
      if (d > 0 && d < 1.5) r.watched += d;
    }
    lastT = v.currentTime;
    if (r.dur) for (const m of [25, 50, 75]) if (!r.marks.has(m) && r.watched / r.dur * 100 >= m)  // share actually watched, not skipped to { r.marks.add(m); log("video_progress", { video: vname(), value: m }); }
  });
  v.addEventListener("seeking", () => { lastT = null; });
  v.addEventListener("loadstart", () => { lastT = null; });
  v.addEventListener("play", () => { lastT = v.currentTime; });
  v.addEventListener("ended", () => {
    const n = vname(), r = rec();
    log("video_complete", { video: n, value: 100, watched_s: +r.watched.toFixed(1) });
    reach(n === "opening" ? "opening_done" : "path_done");
  });

  // ---- which screen is showing
  for (const id of ["choose", "end"]) {
    const el = document.getElementById(id);
    if (!el) continue;
    let was = el.classList.contains("on");
    new MutationObserver(() => {
      const on = el.classList.contains("on");
      if (on && !was) { log("screen", { label: id }); if (id === "end") reach("end_screen"); if (id === "choose") reach("opening_done"); }
      was = on;
    }).observe(el, { attributes: true, attributeFilter: ["class"] });
  }

  // ---- clicks on everything that matters
  const NAMES = [
    ["#go", () => { reach("started"); return "press_start"; }],
    [".path", el => { reach("path_chosen"); return "choose_" + el.dataset.p; }],
    ["#other", () => "try_other_path"],
    ["#again", () => "watch_again"],
    ["#home", () => "home"],
    ["#mute", () => (v.muted ? "unmute" : "mute")],
    [".linkcard", () => "find_out_more_card"],
    [".social .yt", () => "social_youtube"],
    [".social .ig", () => "social_instagram"],
    [".social .tt", () => "social_tiktok"],
    ["#rail .yt", () => "rail_playlist"],
    ["#rail a[href*='mtu.ie']", () => "rail_mtu"]
  ];
  document.addEventListener("click", e => {
    for (const [sel, name] of NAMES) {
      const el = e.target.closest && e.target.closest(sel);
      if (el) {
        const label = name(el);
        log("click", { label, video: vname() });
        if (el.tagName === "A") { reach("clicked_out"); flush(); } // they may be leaving the page
        return;
      }
    }
  }, true);

  // ---- end-screen scroll depth (did they reach the CAO points, the core skills, the links?)
  const end = document.getElementById("end");
  let deepest = 0;
  if (end) end.addEventListener("scroll", () => {
    const d = Math.round((end.scrollTop + end.clientHeight) / end.scrollHeight * 100 / 25) * 25;
    if (d > deepest) { deepest = d; log("end_scroll", { value: d }); }
  }, { passive: true });

  // ---- visit summary when the page is hidden or closed
  let summarised = false;
  function summary(final) {
    const vids = {};
    for (const k in W) vids[k] = +W[k].watched.toFixed(1);
    log("visit_summary", { label: furthest, watched_s: +Object.values(vids).reduce((a, b) => a + b, 0).toFixed(1), detail: JSON.stringify(vids), value: Math.round(performance.now() - T0) / 1000 });
    flush(final);
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") summary(true); });
  addEventListener("pagehide", () => { if (!summarised) { summarised = true; summary(true); } });

  log("page_open", { label: MODE });

  // ---- for research.js
  window.BIS_TRACK = {
    mode: MODE,
    log,
    flush,
    enable(details) { who = Object.assign(who, details || {}); allowed = !!C.ENDPOINT && C.RESEARCH_ENABLED === true && !!C.ETHICS_REF; if (allowed) { log("consent_given"); flush(); } return allowed; },
    disable() { allowed = false; queue = []; }
  };
})();
