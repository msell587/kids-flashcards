// Offline support: saves every page, script and style on the device the first time the app is opened.
// Each flashcard picture is saved the first time it is shown, so the first visit stays small.
// Change VERSION when you change or remove pictures, so devices fetch them again.
const VERSION = "v279";
const CACHE = "lets-learn-" + VERSION;

importScripts("topics.js");

const APP_FILES = [
  "./", "index.html", "offline.html", "teacher.html", "voice-help.html", "game.html", "season-game.html", "autumn-guess.html", "summer-guess.html", "spring-guess.html",  "winter-guess.html", "season-quiz.html","weather-sort.html","weather-quiz.html","weather-memory.html","weather-chart.html","clothes-game.html","weather-feelings-game.html","picture-guess.html","classroom-game.html", "colouring.html", "print.html", "worksheet.html",
  "theme.css", "style.css", "game.css", "teacher.css",
  "topics.js", "flashcards.js", "animals.js", "effects.js", "voice.js", "game.js", "teacher.js", "teacher-content.js", "colouring-scenes.js", "pwa.js", "nav.js", "messages.js", "game-common.js", "topic-picker.js", "save-print.js", "bigscreen.js", "guess-print.js", "guess-pdf.js",
  "fonts/nunito-latin-500-normal.woff2", "fonts/nunito-latin-700-normal.woff2", "fonts/nunito-latin-800-normal.woff2", "fonts/playwrite-es-latin-400-normal.woff2",
  "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/apple-touch-icon.png"
];

// The built site (dist/) gives CSS and fonts hashed names such as assets/theme-1a2b3c.css.
// The build (vite.config.js) writes those names here, so they are saved for offline use too.
const BUILT_ASSETS = [];

// Topic pages are saved up front; their pictures are saved when first shown (see the fetch handler)
function topicPages() {
  return [...new Set(Object.values(TOPICS).map(topic => topic.page))];
}

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.all(
        APP_FILES.concat(BUILT_ASSETS, topicPages()).map(url =>
          // Save each file on its own: one missing file should not stop the others being saved
          cache.add(encodeURI(url)).catch(() => {
            console.warn("Could not save for offline use:", url);
          })
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function save(request, response) {
  if (response.ok || response.type === "opaque") {
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(request, copy));
  }
  return response;
}

// Pages, scripts and styles: the newest copy from the internet is used first, so a teacher's device
// shows an update as soon as it is published. If the internet is slow (3 seconds) or unavailable, the saved
// copy is shown instead, so the app still works offline. The newest copy is saved for next time.
// Pictures and fonts: saved copy first, because they rarely change.
const NETWORK_WAIT_MS = 3000;
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const fresh = request.mode === "navigate" || ["script", "style", "manifest"].includes(request.destination);
  if (fresh) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      // "no-cache" asks the server whether there's a newer copy instead of trusting the browser's short-term cache
      const network = fetch(request.mode === "navigate" ? request.url : request, { cache: "no-cache" })
        .then(response => save(request, response))
        .catch(() => null);
      const timeout = new Promise(resolve => setTimeout(() => resolve(null), NETWORK_WAIT_MS));
      const first = await Promise.race([network, timeout]);
      if (first) return first;
      const saved = await cache.match(request, { ignoreSearch: true });
      if (saved) return saved;
      const late = await network;
      if (late) return late;
      // A page that was never saved, opened offline: show a friendly page instead of the browser's error
      if (request.mode === "navigate") {
        const offline = await cache.match("offline.html");
        if (offline) return offline;
      }
      return Response.error();
    })());
  } else {
    event.respondWith(
      caches.match(request).then(saved => saved || fetch(request).then(response => save(request, response)))
    );
  }
});
