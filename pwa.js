// Lets the app be installed and used offline (works once it's served from a web address, not from a file)
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  // No automatic reload here: that could restart a game in the middle of a round.
  // The newest copy of each page is fetched from the internet first (see sw.js), so updates show on the next visit.
  navigator.serviceWorker.register("sw.js").catch(() => {
    // Offline mode isn't available here; the app still works online
  });
}

// The Back and Home buttons are added by nav.js, the same way on every page.

// Drop-down menus (the More and Tools menus) close when anything else on the page is clicked,
// or when one of their links or buttons is used. Clicking a menu's own button still opens and closes it.
document.addEventListener("click", event => {
  document.querySelectorAll("details[open]").forEach(menu => {
    if (!menu.querySelector("summary").contains(event.target)) menu.open = false;
  });
});
