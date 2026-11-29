// Friendly messages instead of blank areas, browser error pages or pop-up alerts. Loaded on every page.
//   showMessage(text, { link: { label, href }, sticky, id }) shows a short note at the bottom of the screen.
//     It closes by itself after a few seconds, unless sticky; the × button closes it at once.
//   A picture that cannot load shows a friendly placeholder in its place, instead of a broken image.
//   Losing the internet connection shows a note until it comes back.
(function friendlyMessages() {
  const shown = new Map();
  let tray = null;

  function getTray() {
    if (!tray) {
      tray = document.createElement("div");
      tray.className = "message-tray";
      tray.setAttribute("role", "status");
      tray.setAttribute("aria-live", "polite");
      document.body.append(tray);
    }
    return tray;
  }

  function hideMessage(id) {
    const note = shown.get(id);
    if (!note) return;
    note.remove();
    shown.delete(id);
  }

  function showMessage(text, options = {}) {
    const id = options.id || text;
    hideMessage(id);
    const note = document.createElement("div");
    note.className = "message";
    const words = document.createElement("p");
    words.textContent = text;
    note.append(words);
    if (options.link) {
      const link = document.createElement("a");
      link.href = options.link.href;
      link.textContent = options.link.label;
      note.append(link);
    }
    const close = document.createElement("button");
    close.type = "button";
    close.className = "message-close";
    close.setAttribute("aria-label", "Close this message");
    close.textContent = "×";
    close.addEventListener("click", () => hideMessage(id));
    note.append(close);
    getTray().append(note);
    shown.set(id, note);
    if (!options.sticky) setTimeout(() => hideMessage(id), 9000);
  }

  window.showMessage = showMessage;
  window.hideMessage = hideMessage;

  // Pictures: a friendly placeholder (same size and place) instead of the browser's broken-image icon
  function placeholder(online) {
    const line = online ? "This picture didn't load" : "This picture needs the internet";
    const svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'>" +
      "<rect width='400' height='300' rx='28' fill='#e8f2fa'/>" +
      "<text x='200' y='138' font-size='64' text-anchor='middle'>" + (online ? "🖼️" : "📶") + "</text>" +
      "<text x='200' y='204' font-family='Nunito, Arial, sans-serif' font-size='26' font-weight='800' fill='#245a83' text-anchor='middle'>" + line + "</text>" +
      "</svg>";
    return { src: "data:image/svg+xml," + encodeURIComponent(svg), alt: line };
  }
  document.addEventListener("error", event => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    // Leave pictures the page already handles itself, and the placeholder itself
    if (img.onerror || img.src.startsWith("data:")) return;
    const { src, alt } = placeholder(navigator.onLine);
    img.src = src;
    img.alt = alt;
  }, true);

  // The internet connection
  const OFFLINE = "You're offline. Topics you've already opened still work; new pictures and colouring sheets need the internet.";
  function connectionChanged() {
    if (navigator.onLine) hideMessage("offline");
    else showMessage(OFFLINE, { id: "offline", sticky: true });
  }
  window.addEventListener("online", connectionChanged);
  window.addEventListener("offline", connectionChanged);
  if (!navigator.onLine) connectionChanged();
})();
