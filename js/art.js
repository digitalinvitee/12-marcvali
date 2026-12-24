/* Code-drawn SVG illustrations. Each scene is a set of named layers that can be replaced independently. */
window.Art = (() => {
  const rng = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const n = v => Math.round(v * 10) / 10;
  const stops = list => list.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
  const lin = (id, list, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;
  const rad = (id, list, cx = .5, cy = .5, r = .5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(list)}</radialGradient>`;
  /* ---------------- 03: twelve grapes ---------------- */
  /* The owner's bunch (tools/cut-grapes.js). It has nine berries; three of them appear a second time lower down, so that there is one for every month.
     x, y, tilt in degrees, half width, half height, nearness, portrait in art/grapes.webp; index = month */
  const SPOTS = [
    [106.9, 111.8, -25, 37.1, 32.1, 2, 0], [161.9, 137, 0, 32.3, 35.7, 18, 1], [228.5, 117.6, 35, 39.3, 35, 16, 2],
    [105.2, 181.6, -45, 37.9, 34.5, 13, 3], [159.5, 214, 0, 33.3, 38.8, 34, 5], [219.9, 187.5, 50, 38.6, 34.7, 14, 4],
    [114, 252, 14, 31.8, 38.1, 8, 6], [163, 287, 40, 37, 33.6, 26, 4], [211, 257, -12, 31.8, 36.9, 10, 7],
    [126, 325, -7, 32, 35.4, 16, 1], [202, 329, 28, 37.4, 33.6, 18, 2], [165, 374, 0, 32.6, 38.3, 31, 8]
  ];
  const REACH = 1.1;   // a portrait shows a little more than the berry itself

  /* a berry without WebGL: its portrait in an oval; the golden ones (saved, then done) are in art/grapes-gold.webp and always face the flame */
  const portrait = ([x, y, tilt, rx, ry, , tile], state, p) => {
    const G = 1.143, w = n(REACH * 6), left = n(-(tile % 3 * 2 + 1) * REACH), top = n(-(Math.floor(tile / 3) * 2 + 1) * REACH);
    const natural = `<image href="art/grapes.webp" x="${left}" y="${top}" width="${w}" height="${w}"/>`;
    const gold = (extra = '') => `<image href="art/grapes-gold.webp" x="${-G * (state === 'done' ? 3 : 1)}" y="${-G}" width="${G * 4}" height="${G * 2}" transform="rotate(${-tilt})" ${extra}/>`;
    const picture = state === 'empty' ? natural : state === 'draft' ? natural + gold('opacity=".3"') : gold();
    return `<g class="flat" transform="translate(${x} ${y})"><g transform="rotate(${tilt}) scale(${rx} ${ry})" clip-path="url(#${p}oval)">${picture}</g></g>`;
  };
  const defs = p => `<defs><clipPath id="${p}oval"><circle r="1"/></clipPath>
      ${rad(p + 'spark', [[0, '#FFFBEA'], [.12, '#FFEBB4', .85], [.4, '#FFD27A', .22], [1, '#FFC766', 0]])}</defs>`;
  /* the glint of polished gold: two thin lens rays and a small bloom where the flame is mirrored */
  const glint = (x, y, r, p) => `<g transform="translate(${n(x)} ${n(y)})"><g class="glint" fill="url(#${p}spark)"><circle r="${n(r * .72)}"/><ellipse rx="${n(r * 1.6)}" ry="${n(r * .11)}"/><ellipse rx="${n(r * .11)}" ry="${n(r * 1.25)}"/></g></g>`;

  /* states[i]: 'empty' | 'draft' | 'saved' | 'done'. opts: interactive, active, months.
     The controls follow the months, the berries are drawn from the farthest to the nearest. */
  function grapeCluster(states, opts = {}) {
    const p = opts.id || 'g-', order = SPOTS.map((_, i) => i).sort((a, b) => SPOTS[a][5] - SPOTS[b][5]);
    const control = ([x, y, tilt, rx, ry], i) => {
      const a11y = opts.interactive
        ? `tabindex="0" role="button" data-month="${i}" aria-label="${opts.months[i]}: ${T.bunch.state[states[i]]}"${opts.active === i ? ' aria-current="true"' : ''}` : '';
      return `<g class="grape${opts.active === i ? ' is-active' : ''}" transform="translate(${x} ${y})" ${a11y}>
        <ellipse class="ring" rx="${n(rx + 1)}" ry="${n(ry + 1)}" transform="rotate(${tilt})"/>${opts.interactive ? '<circle r="34" fill="transparent"/>' : ''}</g>`;
    };
    return `<svg class="cluster" viewBox="18 0 324 428" ${opts.interactive ? 'role="group"' : 'role="img"'} aria-label="${T.bunch.label}">
      ${defs(p)}${order.map(i => portrait(SPOTS[i], states[i] || 'empty', p)).join('')}
      <image class="leaf-front" href="art/vine-front.webp" x="18" y="0" width="324" height="428"/>
      ${SPOTS.map(control).join('')}${SPOTS.map(([x, y, , rx], i) => states[i] === 'done' ? glint(x - rx * .5, y - rx * .58, rx * .82, p) : '').join('')}</svg>`;
  }

  /* the same berry as in the bunch, seen from close up */
  const closeUp = i => { const [, , tilt, rx, ry, , tile] = SPOTS[i], k = 41.5 / Math.max(rx, ry); return [0, 2, tilt, n(rx * k), n(ry * k), 0, tile]; };
  const soloGrape = (i, state) => `<svg viewBox="-50 -56 100 112" aria-hidden="true">${defs('solo-')}${portrait(closeUp(i), state, 'solo-')}${state === 'done' ? glint(-21, -25, 25, 'solo-') : ''}</svg>`;

  const particles = count => {
    const r = rng(5);
    return `<div class="particles" aria-hidden="true">${Array.from({ length: count }, () => `<i style="left:${n(6 + r() * 88)}%;top:${n(10 + r() * 80)}%;animation-delay:${n(r() * 5)}s"></i>`).join('')}</div>`;
  };

  return { SPOTS, closeUp, grapeCluster, soloGrape, particles };
})();
