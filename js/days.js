/* Dates as the person sees them: always the local calendar, written as 2027-01-31 in storage and as "31 იანვარი" on the page. */
window.Days = (() => {
  const two = n => String(n).padStart(2, '0');
  const key = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  const today = () => key(new Date());
  /* the local day of a stored moment, '' when there is none */
  const of = iso => { const d = new Date(iso); return iso && !isNaN(d) ? key(d) : ''; };
  const valid = v => { if (!/^\d{4}-\d\d-\d\d$/.test(v)) return false; const [y, m, d] = v.split('-').map(Number); return key(new Date(y, m - 1, d)) === v; };
  const show = (v, year = true) => { if (!valid(v)) return ''; const [y, m, d] = v.split('-').map(Number); return `${d} ${T.months[m - 1]}${year ? ', ' + y : ''}`; };

  return {
    today, of, valid, show,
    /* the edition year has not begun, goes on, or is over */
    phase() { const y = new Date().getFullYear(); return y < CONFIG.year ? 'before' : y > CONFIG.year ? 'after' : 'during'; },
    month: () => today().slice(0, 7),
    greeting(name) {
      const h = new Date().getHours(), g = T.home.greeting;
      return name ? `${h >= 5 && h < 12 ? g.morning : h >= 12 && h < 18 ? g.day : g.evening}, ${name}` : g.day;
    },
    /* one sentence for the whole day, the next one tomorrow */
    thought() { const n = new Date(), days = Math.round(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5); return T.thoughts[days % T.thoughts.length]; }
  };
})();
