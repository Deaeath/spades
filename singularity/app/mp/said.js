'use strict';
/*
  What stands on a card, as lines a person can write over (docs/drivers/MOVING_PICTURES.md, "On the page"): its title
  first, then each thing under it. lib/cards.js `linesTo` reads such lines back into the card, so what is not touched
  comes back as it was; the page and the maker use this one file.

    MPSaid.on(card)      { kind, data } → 'Nights at sea\nAda 212\nBram 164'
    MPSaid.of(shot)      a few words for a shot in the row: what is on it, said in it or seen in it
*/
(function (root, make) { const S = make(); if (typeof module !== 'undefined' && module.exports) module.exports = S; else root.MPSaid = S; })(typeof window !== 'undefined' ? window : globalThis, () => {
  const t = (v) => (v == null ? '' : String(v).replace(/\s*\n\s*/g, ' ').trim());
  const item = (x, kind) => { if (x == null) return ''; if (typeof x !== 'object') return t(x); if (x.who || kind === 'talk') return x.who ? `${t(x.who)}: ${t(x.text)}` : t(x.text); return [t(x.name || x.text || x.title), t(x.value)].filter(Boolean).join(' '); };
  const on = (card) => {
    if (!card || typeof card !== 'object') return ''; const d = card.data || {}; const kind = card.kind || 'title'; if (kind === 'words') return t(d.words || d.title || (d.lines || []).map((l) => (typeof l === 'string' ? l : (l.words || []).map((w) => w.text || w).join(' '))).join(' '));
    const counted = d.value != null && d.value !== '' ? `${t(d.value)}${/^[%°]/.test(t(d.unit)) || !t(d.unit) ? t(d.unit) : ` ${t(d.unit)}`}` : ''; const rest = (d.items || []).map((x) => item(x, kind)); if (d.unit && d.value == null && ['bars', 'line'].includes(kind)) d.items && rest.forEach((r, i) => { if (/\d$/.test(r)) rest[i] = `${r}${/^[%°]/.test(t(d.unit)) ? '' : ' '}${t(d.unit)}`; });
    return [t(d.title), counted, t(d.under), t(d.price), ...rest, t(d.address)].filter(Boolean).join('\n');
  };
  const of = (s) => { if (!s) return ''; const c = s.card && s.card.kind !== 'words' ? on(s.card).split('\n')[0] : ''; return t(c || s.say || s.see || (s.card ? on(s.card) : '') || s.kind).slice(0, 110); };
  return { on, of, item };
});
