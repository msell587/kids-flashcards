// Picture cards for choosing a topic, and then a sheet or a game (Printables and Class games).
// The topic pictures are the same ones as the tiles on the home page.
const TOPIC_PICTURES = {
  animals: "images/animals/elephant.webp",
  explorers: "images/garden/butterfly.webp",
  undersea: "images/undersea/fish.webp",
  garden: "images/garden/carrot.webp",
  seasons: "images/seasons and weather/autumn.webp",
  weather: "images/seasons and weather/sunny.webp",
  feelings: "images/feelings/happy.webp",
  house: "images/house/house.webp",
  toys: "images/toys/kite.webp",
  community: "images/community-helpers/doctor.webp",
  city: "images/city/city.webp",
  transport: "images/city/bus.webp",
  colors: "images/colors/red.webp",
  shapes: "images/shapes/circle.webp",
  opposites: "images/seasons and weather/wet.webp",
  numbers: "images/numbers/one.svg",
  days: "images/days/calendar-monday.svg",
  months: "images/months/january.svg",
  christmas: "images/christmas/santa.webp",
  madrid: "images/madrid/madrid.webp",
};

const TopicPicker = (function () {
  function escapeHtml(text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // The picture at the top of a card: a photo or drawing, or a big emoji when there is none
  function art(item) {
    return item.picture
      ? `<img class="pick-art" src="${encodeURI(item.picture)}" alt="">`
      : `<span class="pick-art pick-icon" aria-hidden="true">${item.icon || "📄"}</span>`;
  }

  // Arrow keys move between the cards (Tab works too): left/right one card, up/down one row
  function arrowKeys(grid) {
    grid.addEventListener("keydown", event => {
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: "row", ArrowUp: "-row" }[event.key];
      if (!step) return;
      const cards = [...grid.querySelectorAll(".pick-card")];
      const at = cards.indexOf(document.activeElement);
      if (at < 0) return;
      event.preventDefault();
      const firstTop = cards[0].offsetTop;
      const perRow = Math.max(1, cards.filter(card => card.offsetTop === firstTop).length);
      const move = step === "row" ? perRow : step === "-row" ? -perRow : step;
      cards[Math.max(0, Math.min(cards.length - 1, at + move))].focus();
    });
  }

  // Fill a grid with topic cards. items: [{ id, title, picture?, icon? }]. onChoose(id) runs on a tap or Enter.
  function topics(grid, items, onChoose) {
    grid.innerHTML = items.map(item =>
      `<button type="button" class="pick-card" data-id="${escapeHtml(item.id)}" aria-pressed="false">` +
      `${art(item)}<span class="pick-name">${escapeHtml(item.title)}</span></button>`
    ).join("");
    grid.addEventListener("click", event => {
      const card = event.target.closest(".pick-card");
      if (card) onChoose(card.dataset.id);
    });
    arrowKeys(grid);
  }

  // Show which card is chosen
  function mark(grid, id) {
    grid.querySelectorAll("button.pick-card").forEach(card => card.setAttribute("aria-pressed", String(card.dataset.id === id)));
  }

  // After a choice, bring the results into view and move keyboard focus to their heading
  function reveal(section, heading) {
    section.hidden = false;
    heading.focus({ preventScroll: true });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  }

  // A link that names a topic opens with its results already in view (focus stays at the top of the page)
  function show(section) {
    section.hidden = false;
    section.scrollIntoView({ block: "start" });
  }

  return { topics, mark, art, reveal, show, arrowKeys, escapeHtml };
})();
