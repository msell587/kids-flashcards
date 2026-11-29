// One navigation pattern on every page except Home:
//   "← Back" at the top left: back to the previous page on this site, or else to the page's
//   parent (<body data-back="weather.html">, or document.body.dataset.back set by the page),
//   or else to Home.
//   "Home" at the top right, only on pages two or more steps away from Home.
// The page's Big screen button, if it has one, moves up into the same bar.
// Load it as the last script on the page, so any parent page set by the page's own script is known.
(function pageNav() {
  const file = decodeURIComponent(location.pathname.split("/").pop() || "index.html");
  if (file === "index.html") return;

  // Pages opened straight from the home page: Back already goes Home, so no Home button
  const ONE_STEP_FROM_HOME = new Set([
    "animals.html", "insects.html", "undersea.html", "garden.html", "seasons.html", "weather.html",
    "feelings.html", "house.html", "toys.html", "community.html", "city.html", "transport.html",
    "colors.html", "shapes.html", "opposites.html", "numbers.html", "days.html", "months.html",
    "christmas.html", "madrid.html",
    "teacher.html", "printables.html", "classroom-game.html", "privacy.html", "school.html",
  ]);

  const back = document.createElement("a");
  back.className = "nav-btn nav-back";
  back.href = document.body.dataset.back || "index.html";
  back.innerHTML = '<span aria-hidden="true">←</span> Back';
  back.addEventListener("click", event => {
    // Only step back through history when the previous page was part of this site
    let cameFromThisSite = false;
    try {
      cameFromThisSite = Boolean(document.referrer) && new URL(document.referrer).origin === location.origin;
    } catch (error) {
      // No usable referrer: follow the link instead
    }
    if (cameFromThisSite && history.length > 1) {
      event.preventDefault();
      history.back();
    }
  });

  const end = document.createElement("div");
  end.className = "page-nav-end";

  // The Big screen button joins the bar, so the game's own buttons are only about the game
  const bigScreen = document.querySelector("[data-big-screen]");
  if (bigScreen) {
    const oldHolder = bigScreen.parentElement;
    bigScreen.className = "nav-btn nav-quiet";
    end.append(bigScreen);
    if (oldHolder && oldHolder.children.length === 0 && !oldHolder.textContent.trim()) oldHolder.remove();
  }

  if (!ONE_STEP_FROM_HOME.has(file)) {
    const home = document.createElement("a");
    home.className = "nav-btn nav-home";
    home.href = "index.html";
    home.textContent = "Home";
    end.append(home);
  }

  const nav = document.createElement("nav");
  nav.className = "page-nav";
  nav.setAttribute("aria-label", "Page");
  nav.append(back, end);
  document.body.prepend(nav);
  document.body.classList.add("has-page-nav");
})();
