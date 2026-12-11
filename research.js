/* BIS choose-your-story: research version.
   Shows the information sheet and consent before the app, takes the workshop and participant codes
   the facilitator hands out (no names), asks two short questions before and four after, and only
   then lets track.js send anything. If consent is not given, the app still plays and nothing is sent. */
(function () {
  "use strict";
  const C = window.BIS_CONFIG || {};
  const T = window.BIS_TRACK;
  const stage = document.getElementById("stage");
  const live = !!C.ENDPOINT && C.RESEARCH_ENABLED === true && !!C.ETHICS_REF;
  const el = (tag, attrs, ...kids) => {
    const n = document.createElement(tag);
    for (const k in attrs || {}) k === "class" ? (n.className = attrs[k]) : n.setAttribute(k, attrs[k]);
    for (const c of kids) n.append(c);
    return n;
  };
  const scale = (name, q, lo, hi) => {
    const f = el("fieldset", { class: "rq" }, el("legend", {}, q));
    const row = el("div", { class: "scale" });
    for (let i = 1; i <= 5; i++) {
      const id = name + i;
      row.append(el("input", { type: "radio", name, id, value: String(i) }), el("label", { for: id }, String(i)));
    }
    f.append(row, el("div", { class: "ends" }, el("span", {}, lo), el("span", {}, hi)));
    return f;
  };
  const choice = (name, q, opts) => {
    const f = el("fieldset", { class: "rq" }, el("legend", {}, q));
    opts.forEach((o, i) => {
      const id = name + i;
      f.append(el("div", { class: "opt" }, el("input", { type: "radio", name, id, value: o[0] }), el("label", { for: id }, o[1])));
    });
    return f;
  };
  const val = (form, name) => { const c = form.querySelector(`input[name="${name}"]:checked`); return c ? c.value : ""; };

  const box = el("section", { class: "ov on", id: "research", "aria-label": "About this study" });
  const page = el("div", { class: "rpage" });
  box.append(page);
  stage.append(box);
  const show = (...kids) => { page.replaceChildren(...kids); box.scrollTop = 0; const h = page.querySelector("h2"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } };
  const done = () => { box.classList.remove("on"); setTimeout(() => box.remove(), 400); document.getElementById("go").focus({ preventScroll: true }); };
  let consented = false;

  // 1. information sheet
  function info() {
    const note = live ? null : el("p", { class: "warn" }, "Test mode: data collection is switched off, so nothing you do here is recorded.");
    show(
      el("p", { class: "kick" }, "Research version"),
      el("h2", {}, "Before you start"),
      ...(note ? [note] : []),
      el("p", {}, "This is part of the study: " + (C.STUDY_TITLE || "BIS Professional Identity") + ", led by " + (C.RESEARCHER || "MTU") + "."),
      el("p", {}, "We want to learn how people explore the Business Information Systems degree. If you agree, this page records:"),
      el("ul", {},
        el("li", {}, "which path you pick and how much of each video you watch"),
        el("li", {}, "which buttons and links you click"),
        el("li", {}, "your answers to six short questions")),
      el("p", {}, "We do not record your name, email or anything else that identifies you. You use a code your workshop leader gives you."),
      el("p", {}, "Taking part is your choice. You can stop at any time, and you can ask for your answers to be removed later by giving your code" + (C.CONTACT_EMAIL ? " to " + C.CONTACT_EMAIL : " to the workshop leader") + "."),
      el("p", { class: "small" }, "Ethics approval: " + (C.ETHICS_REF || "not yet entered")),
      el("div", { class: "racts" },
        el("button", { type: "button", id: "rNext" }, "Continue"),
        el("button", { type: "button", class: "ghost", id: "rSkip" }, "Just watch, don't record me"))
    );
    page.querySelector("#rNext").onclick = details;
    page.querySelector("#rSkip").onclick = () => { T.disable(); done(); };
  }

  // 2. codes, role, age and consent
  function details() {
    const f = el("form", { novalidate: "" });
    f.append(
      el("p", { class: "kick" }, "Research version"),
      el("h2", {}, "Your codes"),
      el("label", { class: "fld" }, "Workshop code", el("input", { name: "workshop", maxlength: "12", autocomplete: "off", required: "" })),
      el("label", { class: "fld" }, "Your participant code", el("input", { name: "participant", maxlength: "12", autocomplete: "off", required: "" })),
      el("p", { class: "small" }, "Use the code on your card. Please don't type your name."),
      choice("role", "Which best describes you?", [["student", "Secondary school student"], ["guidance", "Careers teacher or guidance counsellor"], ["parent", "Parent or guardian"], ["other", "Other"]]),
      choice("age", "Your age", [["18plus", "I am 18 or over"], ["u18_form", "I am under 18 and my parent or guardian has signed the consent form"], ["u18_none", "I am under 18 and don't have a signed form"]]),
      el("fieldset", { class: "rq" }, el("legend", {}, "Consent"),
        el("div", { class: "opt" }, el("input", { type: "checkbox", id: "c1", name: "c1" }), el("label", { for: "c1" }, "I have read the information about this study")),
        el("div", { class: "opt" }, el("input", { type: "checkbox", id: "c2", name: "c2" }), el("label", { for: "c2" }, "I agree that my viewing, clicks and answers can be recorded with my code")),
        el("div", { class: "opt" }, el("input", { type: "checkbox", id: "c3", name: "c3" }), el("label", { for: "c3" }, "I know I can stop at any time"))),
      el("p", { class: "err", role: "alert" }),
      el("div", { class: "racts" }, el("button", { type: "submit" }, "I agree, continue"), el("button", { type: "button", class: "ghost", id: "rBack" }, "Back"))
    );
    show(f);
    f.querySelector("#rBack").onclick = info;
    f.onsubmit = e => {
      e.preventDefault();
      const code = s => s.trim().replace(/[^\w\-]/g, "").slice(0, 12);
      const w = code(f.workshop.value), p = code(f.participant.value), role = val(f, "role"), age = val(f, "age");
      const err = f.querySelector(".err");
      if (!w || !p) return (err.textContent = "Please enter both codes.");
      if (!role || !age) return (err.textContent = "Please answer both questions.");
      if (age === "u18_none") { T.disable(); return noForm(); }
      if (!(f.c1.checked && f.c2.checked && f.c3.checked)) return (err.textContent = "Please tick all three boxes to take part, or go back and choose to just watch.");
      consented = true;
      T.enable({ workshop: w, participant: p, role, age });
      pre();
    };
  }
  function noForm() {
    show(el("p", { class: "kick" }, "Research version"), el("h2", {}, "Thanks"),
      el("p", {}, "You're welcome to watch, but we can't record anything without a signed form from your parent or guardian. Nothing about you will be saved."),
      el("div", { class: "racts" }, el("button", { type: "button", id: "rGo" }, "Watch the story")));
    page.querySelector("#rGo").onclick = done;
  }

  // 3. two questions before
  function pre() {
    const f = el("form", {});
    f.append(el("p", { class: "kick" }, "Two quick questions"), el("h2", {}, "Before you watch"),
      scale("q_know", "How much do you know about Business Information Systems?", "Nothing", "A lot"),
      scale("q_interest", "How interested are you in a course that mixes business and technology?", "Not at all", "Very"),
      el("div", { class: "racts" }, el("button", { type: "submit" }, "Start the story")));
    show(f);
    f.onsubmit = e => {
      e.preventDefault();
      T.log("survey_pre", { detail: JSON.stringify({ know: val(f, "q_know"), interest: val(f, "q_interest") }) });
      T.flush();
      done();
    };
  }

  // 4. four questions after, shown at the top of the end screen the first time it appears
  const end = document.getElementById("end");
  let asked = false;
  new MutationObserver(() => {
    if (!consented || asked || !end.classList.contains("on")) return;
    asked = true;
    const f = el("form", { class: "rpost", "aria-label": "Four quick questions" });
    f.append(el("p", { class: "kick" }, "Research: four quick questions"),
      scale("q_know", "How much do you know about Business Information Systems now?", "Nothing", "A lot"),
      scale("q_interest", "How interested are you now in a course that mixes business and technology?", "Not at all", "Very"),
      choice("q_path", "Which path did you find more interesting?", [["tech", "Tech"], ["business", "Business"], ["both", "Both the same"], ["neither", "Neither"]]),
      el("label", { class: "fld" }, "One word that sums up BIS for you (optional, no names please)", el("input", { name: "q_word", maxlength: "30", autocomplete: "off" })),
      el("div", { class: "racts" }, el("button", { type: "submit" }, "Send answers"), el("button", { type: "button", class: "ghost", id: "rNo" }, "Skip")));
    const body = end.querySelector(".body");
    body.insertBefore(f, body.firstChild);
    const close = msg => { f.replaceChildren(el("p", { class: "thanks" }, msg)); };
    f.querySelector("#rNo").onclick = () => { T.log("survey_post_skipped"); T.flush(); close("No problem. Thanks for taking part."); };
    f.onsubmit = e => {
      e.preventDefault();
      T.log("survey_post", { detail: JSON.stringify({ know: val(f, "q_know"), interest: val(f, "q_interest"), path: val(f, "q_path"), word: f.q_word.value.trim().slice(0, 30) }) });
      T.flush();
      close("Thanks, your answers are in. Keep exploring below.");
    };
  }).observe(end, { attributes: true, attributeFilter: ["class"] });

  info();
})();
