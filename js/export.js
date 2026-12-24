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
      const sheet = await picture('art/grapes.webp'), side = sheet.width / 3, k = width / 324;
      for (const [x, y, tilt, rx, ry, , tile] of [...Art.SPOTS].sort((a, b) => a[5] - b[5])) {
        ctx.save(); ctx.scale(k, k); ctx.translate(x - 18, y); ctx.rotate(tilt * Math.PI / 180); ctx.scale(rx, ry);
        ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.clip(); ctx.drawImage(sheet, tile % 3 * side, Math.floor(tile / 3) * side, side, side, -1.1, -1.1, 2.2, 2.2); ctx.restore();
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
    ctx.fillStyle = '#170E19'; ctx.fillRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(w / 2, h * .52, 40, w / 2, h * .52, h * .46);
    glow.addColorStop(0, '#5E2741'); glow.addColorStop(.55, '#2E1529'); glow.addColorStop(1, '#170E19');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(202,167,107,.55)'; ctx.lineWidth = 2;
    const m = 44, top = h * .05;
    ctx.beginPath(); ctx.moveTo(m, h - m); ctx.lineTo(m, top + 260);
    ctx.bezierCurveTo(m, top + 60, w * .25, top, w / 2, top);
    ctx.bezierCurveTo(w * .75, top, w - m, top + 60, w - m, top + 260);
    ctx.lineTo(w - m, h - m); ctx.closePath(); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  }

  function text(ctx, str, x, y, font, color) { ctx.font = font; ctx.fillStyle = color; ctx.fillText(str, x, y); }

  async function story() {
    await fonts(T.brand + 'მე უკვე ჩავიფიქრე. შენ?' + T.product);
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
    const ctx = c.getContext('2d');
    backdrop(ctx, 1080, 1920);
    text(ctx, T.brand, 540, 260, `400 50px ${DISPLAY}`, '#CAA76B');
    text(ctx, 'მე უკვე ჩავიფიქრე.', 540, 420, `400 84px ${DISPLAY}`, '#F3DDB0');
    text(ctx, 'შენ?', 540, 545, `400 104px ${DISPLAY}`, '#F3DDB0');
    ctx.drawImage(await grapeImage(720), 180, 610);
    text(ctx, T.product, 540, 1710, `400 44px ${DISPLAY}`, '#E9C896');
    text(ctx, 'ჩაიფიქრე. დაინახე. იმოქმედე.', 540, 1785, `300 32px ${SERIF}`, '#CDB9A6');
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
      text(ctx, 'ჩაიფიქრე. დაინახე.', W / 2, 2060, `400 72px ${DISPLAY}`, '#F3DDB0');
      text(ctx, 'იმოქმედე.', W / 2, 2170, `400 72px ${DISPLAY}`, '#F3DDB0');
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
