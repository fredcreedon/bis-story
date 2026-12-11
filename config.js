/* BIS choose-your-story: settings for analytics.
   Fill these in after following README.md. Nothing is sent anywhere while ENDPOINT is empty. */
window.BIS_CONFIG = {
  // The web app URL from your Google Apps Script deployment (ends in /exec).
  ENDPOINT: "",

  // Everyday version (index.html): anonymous counts of views, watch time and clicks.
  PUBLIC_TRACKING: true,

  // Research version (research.html): stays OFF until you enter the ethics reference
  // and switch this to true. While off, the research page still works but records nothing.
  RESEARCH_ENABLED: false,
  ETHICS_REF: "",                       // e.g. "MTU-REC-2026-xxx" (shown to participants)
  STUDY_TITLE: "BIS Professional Identity: how prospective students explore the BIS degree",
  RESEARCHER: "Dr Fred Creedon, Munster Technological University",
  CONTACT_EMAIL: ""                     // shown to participants for questions and withdrawal
};
