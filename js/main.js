// Boot: storage, offline support, first screen.
import * as store from './store.js';
import { route } from './screens.js';
import { audio } from './audio.js';
import { watchForUpdates, APP_VERSION } from './version.js';
import { seedDemo } from './demo.js';

// test hook (only with ?test in the URL)
if (new URLSearchParams(location.search).has('test')) window.__ritmo = { audio, store };

{ const b = document.getElementById('testBadge'); if (b) b.textContent = `גרסת בדיקה · ${APP_VERSION}`; }
store.load();
seedDemo();
route();
watchForUpdates();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
