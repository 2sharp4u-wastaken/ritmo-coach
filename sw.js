// Offline cache for the app shell. Test copy: same github.io origin as the main Ritmo, so it only ever deletes its own 'ritmocoach-' caches.
// VERSION is written by build.mjs from js/version.js.
const VERSION = 'ritmocoach-v61';
const SHELL = ['./', 'index.html', 'privacy.html', 'manifest.webmanifest', 'onset-worklet.js', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/main.js', 'js/audio.js', 'js/beats.js', 'js/calib.js', 'js/coach.js', 'js/curriculum.js', 'js/grader.js', 'js/highway.js', 'js/limbs.js', 'js/fills.js', 'js/feet.js', 'js/pitch.js', 'js/recorder.js', 'js/screens.js', 'js/session.js', 'js/store.js', 'js/ui.js', 'js/version.js', 'js/notation.js', 'js/practice.js', 'js/tempo.js', 'js/summary.js', 'js/device.js', 'js/demo.js', 'js/rudlib.js', 'js/rudiments.js', 'js/score.js', 'js/readcourse.js', 'js/reading.js', 'js/linear.js', 'js/lineardata.js', 'js/backing.js', 'js/styles.js', 'js/songs.js', 'js/songplay.js', 'js/songedit.js', 'js/readgen.js', 'js/readgame.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('ritmocoach-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // app files: network first (revalidated, not from the browser's HTTP cache) so updates arrive; cache as fallback offline
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return r; }).catch(() => caches.match(req).then(m => m || caches.match('index.html'))));
  } else if (/fonts\.(googleapis|gstatic)\.com/.test(url.host)) {
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return r; })));
  }
});
