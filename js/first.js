/* Runs before anything is drawn: the language of the page, the first pictures, and a word if the app does not come up. */
(function () {
  var device = {}, signedIn = false;
  try { device = JSON.parse(localStorage.getItem('marcvali12.device')) || {}; signedIn = !!localStorage.getItem('marcvali12.auth'); } catch (e) { /* the defaults */ }
  var root = document.documentElement;
  if (device.lang === 'en') { root.lang = 'en'; document.title = '12 Grapes · 2027'; }
  /* .boot is on the page only until the first page is drawn */
  function stuck() { var b = document.querySelector('.boot'); if (b) b.className = 'boot stuck'; }
  addEventListener('error', function (e) { if (e.target && e.target.tagName === 'SCRIPT' && !e.target.dataset.later) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', stuck); else stuck(); } }, true);
  addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.boot a')) { e.preventDefault(); location.reload(); } });
  setTimeout(stuck, 20000);
  /* the two large pictures of the first page, only for those who will see it */
  if (/^#?$|^#intro/.test(location.hash) && !(signedIn && !location.hash)) ['view', 'sill'].forEach(function (name) { var l = document.createElement('link'); l.rel = 'preload'; l.as = 'image'; l.href = 'art/night-' + name + '.webp'; document.head.append(l); });
})();
