/* One family of signs on a 48 grid: a hairline that keeps its weight at every size, a breath of tint inside the main shape (class t)
   and one small solid accent (class a), like the beads on the letters of the headline font. */
window.Icons = (() => {
  const p = (d, cls = '') => `<path${cls && ` class="${cls}"`} d="${d}"/>`;
  const c = (x, y, r, cls = '') => `<circle${cls && ` class="${cls}"`} cx="${x}" cy="${y}" r="${r}"/>`;
  const spin = (count, piece, from = 0) => Array.from({ length: count }, (_, i) => `<g transform="rotate(${from + 360 / count * i} 24 24)">${piece}</g>`).join('');
  const mirror = piece => piece + `<g transform="matrix(-1 0 0 1 48 0)">${piece}</g>`;
  const spark = (x, y, r, cls = 'a') => { const k = r * .16; return p(`M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z`, cls); };
  const beads = (rows, r, step, top, rise) => rows.map((n, row) => Array.from({ length: n }, (_, i) => c(+(24 + (i - (n - 1) / 2) * step).toFixed(2), +(top + row * rise).toFixed(2), r, 't')).join('')).join('');

  const speaker = p('M7 19.500Q7 18 8.500 18H14L22.500 10.800Q24.500 9.300 24.500 12V36Q24.500 38.700 22.500 37.200L14 30H8.500Q7 30 7 28.500Z', 't');
  const tray = p('M8 32V37Q8 41 12 41H36Q40 41 40 37V32');

  const UI = {
    back: p('M29.500 9C26 15.500 21 20.500 14.500 24C21 27.500 26 32.500 29.500 39'),
    next: p('M18.500 9C22 15.500 27 20.500 33.500 24C27 27.500 22 32.500 18.500 39'),
    sound: speaker + p('M30.500 18.500Q34.500 24 30.500 29.500') + p('M35.800 13.500Q43 24 35.800 34.500'),
    mute: speaker + p('M31.500 19.500L40.500 28.500M40.500 19.500L31.500 28.500'),
    home: p('M6 23.500Q16 17 24 7.500Q32 17 42 23.500') + p('M11.500 20V37Q11.500 40.500 15 40.500H33Q36.500 40.500 36.500 37V20', 't') + p('M19.500 40.500V32Q19.500 27.500 24 26Q28.500 27.500 28.500 32V40.500') + c(24, 19, 1.7, 'a'),
    wishes: beads([3, 2, 1], 4.3, 9.2, 20.5, 8.1) + p('M24 15.500Q23.500 9.500 28.500 6.500') + p('M23.800 12.500Q20 6 11.500 8Q14.500 15 23.800 12.500Z', 'a'),
    book: p('M24 13.500Q16.500 8 6.500 9.500V36Q16.500 34.500 24 40Q31.500 34.500 41.500 36V9.500Q31.500 8 24 13.500Z', 't') + p('M24 13.500V40') + p('M12 17Q16 17 19 18.700M12 23.500Q16 23.500 19 25.200') + p('M31.500 11V24L34.500 21.500L37.500 23.500V10Z', 'a'),
    settings: p('M6 16H23.500M34.500 16H42M6 32H13.500M24.500 32H42') + c(29, 16, 5.3, 't') + c(19, 32, 5.3, 't') + c(29, 16, 1.6, 'a') + c(19, 32, 1.6, 'a'),
    profile: c(24, 16.5, 8.3, 't') + p('M8.500 41Q9.500 28.500 24 28.500Q38.500 28.500 39.500 41Z', 't') + c(24, 35, 1.7, 'a'),
    share: tray + p('M24 31V8') + p('M15.500 16Q21 13.500 24 7.500Q27 13.500 32.500 16'),
    download: tray + p('M24 7.500V30.500') + p('M15.500 22.500Q21 25 24 31Q27 25 32.500 22.500'),
    link: p('M20 28L28 20') + p('M22.500 14.500L27.500 9.800Q32 6 37 10.500Q42 15.500 38.200 20.500L33.500 25.500') + p('M25.500 33.500L20.500 38.200Q16 42 11 37.500Q6 32.500 9.800 27.500L14.500 22.500'),
    quill: p('M13.500 33Q13 14 41 7Q38.500 33 17.500 35', 't') + p('M8 42Q15 28 31 17.500'),
    plus: p('M24 11V37M11 24H37'),
    copy: p('M17 17Q17 13.500 20.500 13.500H36Q39.500 13.500 39.500 17V36Q39.500 39.500 36 39.500H20.500Q17 39.500 17 36Z', 't') + p('M11.500 32.500Q8.500 32 8.500 28.500V11.500Q8.500 8 12 8H28Q31.500 8 32 10.500'),
    cloud: p('M14 36.500Q6 36 6 28.500Q6.500 21.500 14 21Q16 11.500 25 11.500Q34 12 35.500 21Q42 22 42 29Q41.500 36 34 36.500Z', 't') + p('M24 32V20.500M19 25.200L24 20.200L29 25.200'),
    lock: p('M11 22.500Q11 20.500 13 20.500H35Q37 20.500 37 22.500V38Q37 41 34 41H14Q11 41 11 38Z', 't') + p('M16.500 20.500V15.500Q17 7.500 24 7.500Q31 7.500 31.500 15.500V20.500') + c(24, 29, 1.9, 'a') + p('M24 31V34.500'),
    gift: p('M9 24H39V37.500Q39 41 35.500 41H12.500Q9 41 9 37.500Z', 't') + p('M7 16.500H41V24H7Z') + p('M24 16.500V41') + p('M24 16.500Q14 16 14.500 10.500Q16 6 20 8.500Q23.500 11 24 16.500Q24.500 11 28 8.500Q32 6 33.500 10.500Q34 16 24 16.500Z') + c(24, 16.500, 1.6, 'a'),
    out: p('M27 9.500H13.500Q10.500 9.500 10.500 12.500V35.500Q10.500 38.500 13.500 38.500H27', 't') + p('M20 24H41M33.500 16.500Q36 21.500 41 24Q36 26.500 33.500 31.500'),
    mail: p('M7 13.500Q7 11.500 9 11.500H39Q41 11.500 41 13.500V34.500Q41 37 38.500 37H9.500Q7 37 7 34.500Z', 't') + p('M8 13Q17 23.500 24 26.500Q31 23.500 40 13') + c(24, 26.500, 1.6, 'a'),
    chat: p('M24 8.500Q40 9 41 22.500Q40 36 24 36.500Q20.500 36.500 17.500 35.500L9.500 39.500L11.500 32Q7 28 7 22.500Q8 9 24 8.500Z', 't') + c(17, 23, 1.6, 'a') + c(24, 23, 1.6, 'a') + c(31, 23, 1.6, 'a'),
    remove: p('M15 15L33 33M33 15L15 33'),
    restore: p('M12.500 14.500A16 16 0 1 1 8 25.500') + p('M11 6.500Q12.500 11 12 15.300Q16.500 15 20.500 17'),
    flame: p('M24.500 6Q26 14 31.500 20Q36.500 25.500 35.500 31.500Q34 41 24 41.500Q14 41 12.500 31.500Q12 25 17 20.500Q23.500 14.500 24.500 6Z', 't') + p('M24.300 26Q29 31 27.500 35Q26.500 37.800 24 38Q21.500 37.800 20.500 35Q19.800 31.500 24.300 26Z', 'a'),
    board: p('M9.500 41V21.500Q10 8 24 6.500Q38 8 38.500 21.500V41Z', 't') + spark(24, 23, 8) + p('M17 35.500H31'),
    hourglass: p('M12 7H36M12 41H36') + p('M15.500 7Q15 18 24 24Q33 18 32.500 7M15.500 41Q15 30 24 24Q33 30 32.500 41', 't') + p('M18.500 40Q20 34.500 24 33.500Q28 34.500 29.500 40Z', 'a') + p('M24 25.500V30'),
    moon: p('M29.500 7.500A17.500 17.500 0 1 0 40.500 32A14.500 14.500 0 0 1 29.500 7.500Z', 't') + spark(36.5, 15.5, 5.5) + c(28.500, 22.500, 1.2, 'a'),
    steps: p('M6 40.500H15.500V31.500H25V22.500H34.500V13.500H42') + spark(38, 6.5, 4.5) + c(10.500, 34.500, 1.6, 'a') + c(20, 25.500, 1.6, 'a') + c(29.500, 16.500, 1.6, 'a'),
    growth: p('M24 42V22') + p('M24 26Q13 26.500 9 15Q21 13.500 24 26Z', 't') + p('M24 21Q25 9 39 7Q39 20 24 21Z', 't') + p('M14 42H34') + c(24, 13, 1.7, 'a')
  };

  /* months: snowflake, candle, snowdrop, swallow, blossom, sun, wheat, sea, grapes of twelve berries, wine jar, leaf, chichilaki */
  const grain = p('M24 27Q14.500 26 13.500 15.500Q23 17 24 27Z', 't');
  const MONTHS = [
    spin(6, p('M24 21V6.500M24 12.500L19.500 8.500M24 12.500L28.500 8.500M24 17.500L20.800 14.700M24 17.500L27.200 14.700') + c(24, 4.700, 1.1, 'a')) + p('M24 20.500L27 22.300V25.700L24 27.500L21 25.700V22.300Z', 't'),
    p('M24 5Q29 10.500 28 14.300Q27 17.300 24 17.500Q21 17.300 20 14.300Q19.500 11 24 5Z', 'a') + p('M24 17.500V21') + p('M18.500 22.500Q21 20.300 24 21Q27.500 20.300 29.500 22.500V37H18.500Z', 't') + p('M26 22V27.500Q27.700 30 29.500 27.500') + p('M9.500 37H38.500Q36.500 42.500 24 42.500Q11.500 42.500 9.500 37Z') + p('M37.600 38.500Q43.500 35.500 43 31.500Q41 28.500 38 31.800'),
    p('M20 43Q18.500 22 24.500 12Q27.500 7 31.500 10.500') + p('M31.500 11Q24.500 15 24 24Q24.500 27.500 27 29Q31 23 31.500 11Z', 't') + p('M31.500 11Q38.500 15 39 24Q38.500 27.500 36 29Q32 23 31.500 11Z', 't') + p('M29.300 24.500Q30 29 31.500 31Q33 29 33.700 24.500') + c(31.500, 34.500, 1.2, 'a') + p('M20 43Q9.500 36 10.500 21Q18.500 27.500 20 43Z', 't') + p('M20.500 43Q22 35 28 32.500'),
    p('M4 13Q17 12 24.500 20.500Q29.500 9.500 42 5.500Q40 16.500 33.500 23Q38.500 23.500 40 27.300L44 29.300L39.700 30.500Q37 34.500 30.500 33Q12 28.500 4 13Z', 't') + p('M27 32Q19 34.500 10.500 42.500Q18.500 41 22.500 37.500Q21.500 41 19 44.500Q28.500 40 31 33.200') + c(36.500, 27.500, 1.1, 'a'),
    spin(6, p('M24 20Q16 13.500 20 7Q22 4.500 24 7.500Q26 4.500 28 7Q32 13.500 24 20Z', 't')) + c(24, 24, 3.600) + spin(6, c(24, 21.600, .6, 'a'), 30) + c(24, 24, 1, 'a'),
    c(24, 24, 8.500, 't') + c(24, 24, 5, '') + spin(8, p('M24 12Q21.800 8.500 24 4.500Q26.200 8.500 24 12Z', 'a')) + spin(8, p('M24 12V8.500'), 22.5),
    p('M24 45V17') + mirror(grain + `<g transform="translate(0 11)">${grain}</g>`) + p('M24 17.500Q18.500 11 24 3.500Q29.500 11 24 17.500Z', 'a'),
    p('M13.500 26.500A10.500 10.500 0 0 1 34.500 26.500', 't') + p('M24 11V6M13.200 15.400L9.700 11.900M34.800 15.400L38.300 11.900') + c(8.800, 21.500, 1.1, 'a') + c(39.200, 21.500, 1.1, 'a') + p('M5 32Q10 27 15 31T25 31T35 31T43.500 30') + p('M9 38Q14 33 19 37T29 37T39 37') + p('M17 43Q21 39.500 25 42.500T32.500 42.500'),
    beads([3, 4, 3, 2], 3.7, 7.900, 18.500, 6.900) + p('M24 14.500Q23.500 8.500 29.500 5') + p('M24 12Q19 4.500 9 7.500Q12.500 15.500 24 12Z', 'a') + p('M26 9.500Q33 7.500 36 11.500Q37.500 15 34.500 15.500Q32.500 15 34 13.300'),
    p('M18.500 6.500H29.500') + p('M20 6.500Q20.500 11 16.500 14Q7.500 21.500 15 34.500Q19.500 42 24 42.500Q28.500 42 33 34.500Q40.500 21.500 31.500 14Q27.500 11 28 6.500', 't') + p('M15 15.500Q24 19 33 15.500') + p('M11.800 25Q24 29.500 36.200 25') + c(24, 22.700, 1.2, 'a') + c(17.600, 21.400, 1, 'a') + c(30.400, 21.400, 1, 'a'),
    p('M11.500 37Q5 14.500 41 7.500Q42.500 38.500 11.500 37Z', 't') + p('M6 43Q16 27 33.500 15') + p('M15.500 30.500Q15 24.500 16.500 20M22 24Q22 18.500 24.500 14.500M17 29.300Q24 31.500 29.500 30.500M23.700 22.700Q30 24.500 35.500 22.500'),
    p('M24 44V9') + spark(24, 6.5, 4.5) + mirror(p('M24 13Q15.500 12.500 15 18.500Q15.500 21 17.800 19.800') + p('M24 19Q12.500 18.500 11.500 26Q12 29 14.800 27.500') + p('M24 25.500Q10 25.500 8.500 34Q9 37.500 12.300 35.800') + p('M24 31.500Q16.500 31.500 15.800 37.500Q16.500 40 18.800 38.600')) + mirror(c(19.700, 15.800, .9, 'a') + c(17.500, 23, .9, 'a') + c(16, 30.500, .9, 'a'))
  ];

  /* ---------- the owner's painted signs ----------
     The name of the picture for every sign. A picture is used as soon as assets/icons/ready.js lists it (node tools/icons.js writes that list);
     until then, and also when a picture cannot be loaded, the drawn sign above stands in its place. ASSETS.md describes every picture. */
  const FILES = {
    home: 'home', wishes: 'wishes', book: 'journal', profile: 'profile', settings: 'settings', sound: 'sound-on', mute: 'sound-off', back: 'back', next: 'next',
    share: 'share', download: 'download', link: 'copy-link', quill: 'edit', plus: 'add', remove: 'remove', restore: 'restore', flame: 'focus',
    board: 'vision-board', hourglass: 'year-review', moon: 'new-year-night', steps: 'action-plan', growth: 'progress'
  };
  const EARLIER = { wishes: 'my-wishes' };   // a picture made under its first name is still welcome
  const monthFile = i => 'month-' + String(i + 1).padStart(2, '0');

  const drawn = (inner, cls) => `<svg class="ico ${cls}" viewBox="0 0 48 48" aria-hidden="true">${inner}</svg>`;
  const painted = (file, cls, key) => `<img class="ico ${cls}" src="assets/icons/${file}" width="64" height="64" alt="" aria-hidden="true" draggable="false" decoding="async" onerror="Icons.fallback(this, '${key}')">`;
  const sign = (key, inner, cls) => { const file = window.ICON_FILES?.[key] || window.ICON_FILES?.[EARLIER[key]]; return file ? painted(file, cls, key) : drawn(inner, cls); };
  const byFile = Object.fromEntries([...Object.entries(FILES).map(([name, file]) => [file, UI[name]]), ...MONTHS.map((inner, i) => [monthFile(i), inner])]);

  return {
    names: Object.keys(UI), files: Object.keys(byFile), earlier: Object.values(EARLIER),
    ui: (name, cls = '') => sign(FILES[name], UI[name], cls),
    month: (i, cls = 'orn') => sign(monthFile(i), MONTHS[i], cls),
    /* a larger painted still life of a quiet page; until the owner's picture is in assets/pictures/ there is simply nothing in its place */
    pictures: ['journal-open', 'month-key', 'year-story'],
    picture(name) { const file = window.PICTURE_FILES?.[name]; return file ? `<img class="still" src="assets/pictures/${file}" width="800" height="600" alt="" draggable="false" decoding="async" onerror="this.remove()">` : ''; },
    fallback(img, key) { img.outerHTML = drawn(byFile[key], img.className.replace('ico', '').trim()); }
  };
})();
