/* Story card and wallpaper rendering. Private text is drawn only when passed in explicitly. */
window.Exporter = (() => {
  const SERIF = '"Noto Serif Georgian", Sylfaen, serif';
  const DISPLAY = '"GL Kupiura", ' + SERIF;   // letters from the headline font, numerals from the serif

  async function fonts(sample) {
    if (!document.fonts) return;
    await Promise.all([`400 80px ${DISPLAY}`, `400 40px ${SERIF}`, `300 40px ${SERIF}`].map(f => document.fonts.load(f, sample).catch(() => null)));
  }

  const picture = src => new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = () => reject(new Error(src)); img.src = src; });

  async function grapeImage(width) {
    const height = Math.round(width * 428 / 324), c = Object.assign(document.createElement('canvas'), { width, height }), ctx = c.getContext('2d');
    const [back, front] = await Promise.all(['art/vine-back.webp', 'art/vine-front.webp'].map(picture));
    ctx.drawImage(back, 0, 0, width, height);
    if (await Grapes3D.load()) ctx.drawImage(Grapes3D.snapshot(width), 0, 0);
    else {
      const gold = await picture('art/grapes-gold.webp'), side = gold.height, k = width / 324;
      for (const [x, y, tilt, rx, ry] of [...Art.SPOTS].sort((a, b) => a[5] - b[5])) {
        ctx.save(); ctx.scale(k, k); ctx.translate(x - 18, y); ctx.rotate(tilt * Math.PI / 180); ctx.scale(rx, ry);
        ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.clip(); ctx.rotate(-tilt * Math.PI / 180); ctx.drawImage(gold, 0, 0, side, side, -1.143, -1.143, 2.286, 2.286); ctx.restore();
      }
    }
    ctx.drawImage(front, 0, 0, width, height);
    return c;
  }

  function wrap(ctx, text, max) {
    const lines = [''];
    for (const word of text.replace(/\s+/g, ' ').trim().split(' ')) {
      const tryLine = (lines.at(-1) + ' ' + word).trim();
      if (ctx.measureText(tryLine).width <= max) { lines[lines.length - 1] = tryLine; continue; }
      if (lines.at(-1)) lines.push('');
      for (const ch of word) {
        if (ctx.measureText(lines.at(-1) + ch).width > max) lines.push('');
        lines[lines.length - 1] += ch;
      }
    }
    return lines;
  }

  function backdrop(ctx, w, h) {
    ctx.fillStyle = '#130C16'; ctx.fillRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(w / 2, h * .52, 40, w / 2, h * .52, h * .46);
    glow.addColorStop(0, '#5A2526'); glow.addColorStop(.32, '#3A1722'); glow.addColorStop(.66, '#211321'); glow.addColorStop(1, '#130C16');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  }

  function text(ctx, str, x, y, font, color) { ctx.font = font; ctx.fillStyle = color; ctx.fillText(str, x, y); }

  /* lines: one of T.share.cards, name: '' unless it was asked for. Nothing else ever reaches this picture. */
  async function story(lines, name = '') {
    await fonts([T.brand, ...lines, T.share.invite, name].join(''));
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
    const ctx = c.getContext('2d');
    backdrop(ctx, 1080, 1920);
    text(ctx, T.brand, 540, 260, `400 50px ${DISPLAY}`, '#E8D2A1');
    const size = lines.length > 2 ? 78 : 88, step = size * 1.4;
    lines.forEach((line, i) => text(ctx, line, 540, 400 + i * step, `400 ${size}px ${DISPLAY}`, '#F3DDB0'));
    ctx.drawImage(await grapeImage(720), 180, 640);
    let own = 50;
    if (name) { do ctx.font = `400 ${own}px ${DISPLAY}`; while (ctx.measureText(name).width > 820 && --own > 24); text(ctx, name, 540, 1690, `400 ${own}px ${DISPLAY}`, '#F3DDB0'); }
    text(ctx, T.share.invite, 540, name ? 1772 : 1712, `400 42px ${DISPLAY}`, '#E9C896');
    text(ctx, CONFIG.url.replace(/^https:\/\/|\/$/g, ''), 540, name ? 1836 : 1782, `400 28px ${SERIF}`, '#CDB9A6');
    return c;
  }

  /* wishes: [{month, text}] chosen by the user; empty list gives a privacy-safe wallpaper */
  async function wallpaper(wishes) {
    await fonts(T.brand + wishes.map(w => w.text).join(''));
    const W = 1170, H = 2532;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    backdrop(ctx, W, H);
    // top third stays quiet for the lock-screen clock
    if (!wishes.length) {
      ctx.drawImage(await grapeImage(760), 205, 850);
      text(ctx, T.profile.wallLines[0], W / 2, 2060, `400 72px ${DISPLAY}`, '#F3DDB0');
      text(ctx, T.profile.wallLines[1], W / 2, 2170, `400 72px ${DISPLAY}`, '#F3DDB0');
    } else {
      ctx.drawImage(await grapeImage(360), 405, 600);
      let size = 74, blocks, total;
      do {
        ctx.font = `400 ${size}px ${SERIF}`;
        blocks = wishes.map(w => ({ month: T.months[w.month - 1], lines: wrap(ctx, w.text, W - 260) }));
        total = blocks.reduce((h, b) => h + b.lines.length * size * 1.45 + size * 1.35 + 60, 0);
        if (total > 1180) size -= 3;
      } while (total > 1180 && size > 26);
      let y = 1130 + Math.max(0, (1180 - total) / 2);
      for (const b of blocks) {
        if (y > H - 190) break;
        text(ctx, b.month, W / 2, y, `400 50px ${DISPLAY}`, '#E9C896');
        y += size * 1.35;
        for (const line of b.lines) { if (y > H - 150) break; text(ctx, line, W / 2, y, `400 ${size}px ${SERIF}`, '#F7F0E5'); y += size * 1.45; }
        y += 60;
      }
    }
    text(ctx, T.brand, W / 2, H - 92, `400 50px ${DISPLAY}`, '#E9C896');
    return c;
  }

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  return { story, wallpaper, download, toBlob: c => new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('blob'))), 'image/png')) };
})();
