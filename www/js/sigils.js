// ===========================================================================
// sigils.js — per-feature "sigil" art. A sigil is a soft, glowing motif drawn
// BEHIND a card to give a feature its own identity (not an icon — atmosphere).
//
// How it works: the SVG file's SHAPE is used as a CSS mask, and the app paints
// the feature's accent color through it. So one drawing recolors itself for
// every theme automatically, and the colors inside the SVG don't matter — only
// the shape (alpha). Drop files in www/assets/sigils/<id>.svg.
//
//   Sigils.decorate(cardEl, 'weather')   // glow a weather sigil behind a card
//
// Missing art is handled gracefully: if <id>.svg doesn't exist we fall back to
// _template.svg (so the slot is visible during development), and if nothing is
// found the card is left untouched (no ugly empty box).
// ===========================================================================
(function () {
  // feature id -> which accent channel its glow uses (live theme var)
  const ACCENT = {
    patterns: 'var(--a2-rgb)',
    weather: 'var(--a3-rgb)',
    experiments: 'var(--a3-rgb)',
    decompress: 'var(--a2-rgb)',
    values: 'var(--a1-rgb)',
    mirror: 'var(--a4-rgb)',
    energy: 'var(--a5-rgb)',
    sleep: 'var(--a1-rgb)',
    home: 'var(--a1-rgb)',
    checkin: 'var(--a4-rgb)',
  };

  // cache existence checks so we don't re-probe the same file
  const _found = {};
  function probe(url) {
    if (url in _found) return _found[url];
    _found[url] = fetch(url, { method: 'GET' }).then(r => r.ok).catch(() => false);
    return _found[url];
  }

  function attach(card, url, rgb) {
    if (card.querySelector(':scope > .sigil-layer')) return; // already decorated
    const layer = document.createElement('div');
    layer.className = 'sigil-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.setProperty('--sig-rgb', rgb);
    layer.style.webkitMaskImage = `url("${url}")`;
    layer.style.maskImage = `url("${url}")`;
    card.classList.add('has-sigil');
    card.insertBefore(layer, card.firstChild);
  }

  // Decorate a .glass-card with the sigil for `id`. Async + safe: no-ops if no
  // art exists. Returns the card so callers can chain.
  function decorate(card, id) {
    if (!card) return card;
    const rgb = ACCENT[id] || 'var(--a1-rgb)';
    const real = 'assets/sigils/' + id + '.svg';
    const fallback = 'assets/sigils/_template.svg';
    (async () => {
      if (await probe(real)) return attach(card, real, rgb);
      if (await probe(fallback)) return attach(card, fallback, rgb);
    })();
    return card;
  }

  // Feature pages that should auto-show their sigil behind their first card.
  // (home is bespoke in the dashboard hero; decompress decorates its intro
  // card directly because it has multiple sub-screens.)
  const PAGE_SIGILS = ['patterns', 'weather', 'experiments', 'values', 'mirror', 'energy', 'sleep'];
  function autoDecorate(id, page) {
    if (PAGE_SIGILS.indexOf(id) === -1) return;
    const card = page && page.querySelector('.glass-card');
    if (card) decorate(card, id);
  }

  window.Sigils = { decorate, autoDecorate, ACCENT, PAGE_SIGILS };
})();
