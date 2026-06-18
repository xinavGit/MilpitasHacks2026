// ===========================================================================
// dashboard.js — Home. Rebuilt around a clear visual HIERARCHY instead of a
// flat stack of equal-weight cards:
//
//   1. one HERO     — the single most important thing right now. Adapts to the
//                     time of day + your state (morning briefing, evening
//                     wind-down, a check-in prompt, or today's inner weather).
//   2. a WEATHER strip — quiet, glanceable (skipped when weather IS the hero).
//   3. two GLANCE tiles — last night's sleep + energy now. Small + subordinate.
//   4. one INSIGHT line — the single pattern Anchor noticed (hidden if none).
//   5. a QUICK-LOG row  — four compact shortcuts.
//   6. one CONTINUE card — only when there's an active experiment.
//
// Everything that would be empty hides itself, so a brand-new user sees ~4
// things, not 11. This file is also the REFERENCE for the feature contract:
//   Anchor.register({ id, labelKey, icon, order, tab, render(container) })
//   build UI with UI.el / UI.card / UI.tile / UI.btn, read Store.*, navigate
//   with Anchor.go(id). Keep everything localized via t().
// ===========================================================================
(function () {
  function greeting() {
    const h = new Date().getHours();
    const name = Store.profile.name();
    if (h < 5) return t('dash.greetingNight', { name });
    if (h < 12) return t('dash.greetingMorning', { name });
    if (h < 18) return t('dash.greetingAfternoon', { name });
    return t('dash.greetingEvening', { name });
  }

  function render(root) {
    // ---- header ----
    root.appendChild(UI.el('div', { class: 'page-head' }, [
      UI.el('div', { class: 'eyebrow' }, UI.fmt.date(Store.today(), { weekday: 'long', month: 'long', day: 'numeric' })),
      UI.el('h1', { class: 'page-title serif' }, greeting()),
      Store.streak() > 1 ? UI.el('div', { class: 'small soft mt1' }, t('dash.streak', { n: Store.streak() })) : null,
    ]));

    const grid = UI.el('div', { class: 'col gap4 stagger' });
    root.appendChild(grid);

    // ---- gamification HUD (thin level + light/XP bar) ----
    if (window.Gamify) grid.appendChild(Gamify.hud());

    // ---- decide the ONE hero for this moment ----
    const h = new Date().getHours();
    const evening = h >= 20 || h < 4;
    const morning = h >= 5 && h < 12;
    const todayMood = Store.derive.dayMood(Store.today());
    const canBrief = Store.derive.historyDays() >= 1 && window.LLM && LLM.configured();

    let heroKind;
    if (evening) heroKind = 'winddown';        // night → ease into rest
    else if (!todayMood) heroKind = 'checkin';  // haven't logged today → the key action
    else if (morning && canBrief) heroKind = 'brief'; // morning + data → AI briefing
    else if (canBrief) heroKind = 'brief';
    else heroKind = 'weather';                  // fallback: reflect today back

    grid.appendChild(buildHero(heroKind));

    // ---- quiet weather strip (skip when weather is already the hero) ----
    if (heroKind !== 'weather') grid.appendChild(weatherStrip());

    // ---- two glance tiles: last night + energy now ----
    grid.appendChild(UI.el('div', { class: 'tiles' }, [sleepTile(), energyTile()]));

    // ---- one insight line (self-hides when there's nothing yet) ----
    grid.appendChild(insightCard());

    // ---- quick-log row ----
    grid.appendChild(quickLogCard());

    // ---- one contextual "continue" card ----
    const exp = Store.derive.activeExperiment();
    if (exp) grid.appendChild(experimentCard(exp));
  }

  // =========================================================================
  // HERO — exactly one, styled larger + with an accent aura so it reads as the
  // clear starting point. Accent (--aura) is the RGB of the gradient stop used
  // for the radial glow behind the card content.
  // =========================================================================
  function buildHero(kind) {
    // The aura references the live theme vars (--aN-rgb), NOT fixed colors, so
    // it follows whatever accent the user picked in Settings (aurora/sunset/…).
    let card;
    if (kind === 'brief') { card = aiBriefingCard(); setAura(card, 'var(--a1-rgb)'); }
    else if (kind === 'winddown') { card = windDownHero(); setAura(card, 'var(--a2-rgb)'); }
    else if (kind === 'checkin') { card = checkInHero(); setAura(card, 'var(--a4-rgb)'); }
    else { card = weatherHero(); setAura(card, 'var(--a1-rgb)'); }
    card.classList.add('dash-hero');
    return card;
  }
  function setAura(card, rgb) { card.style.setProperty('--aura', rgb); }

  function checkInHero() {
    return UI.card([
      UI.el('div', { class: 'eyebrow' }, t('dash.todayWeather')),
      UI.el('div', { class: 'hero-title serif mt1' }, t('dash.howAreYou')),
      UI.el('div', { class: 'small soft mt2' }, t('chk.streakKeep')),
      UI.btn(t('dash.checkInNow'), { class: 'btn-primary mt4', block: true, onClick: () => Anchor.go('checkin') }),
    ]);
  }

  function windDownHero() {
    return UI.card([
      UI.el('div', { class: 'row between gap3' }, [
        UI.el('div', { class: 'grow' }, [
          UI.el('div', { class: 'hero-title serif' }, t('dash.windDownReady')),
          UI.el('div', { class: 'small soft mt2' }, t('dash.windDownSub')),
        ]),
        UI.frag('<span style="width:34px;height:34px;display:inline-flex;color:var(--a2)">' + Icons.get('moon') + '</span>'),
      ]),
      UI.btn(t('dash.startWindDown'), { class: 'btn-primary mt4', block: true, icon: 'decompress', onClick: () => Anchor.go('decompress') }),
    ]);
  }

  function weatherHero() {
    const wx = Store.derive.todayWeather();
    return UI.card([
      UI.el('div', { class: 'eyebrow' }, t('dash.todayWeather')),
      UI.el('div', { class: 'row gap3 mt2', style: { alignItems: 'center' } }, [
        UI.el('div', { style: { fontSize: '3.2rem', lineHeight: '1' } }, UI.weatherEmoji(wx || 'cloud')),
        UI.el('div', { class: 'hero-title serif' }, wx ? UI.weatherName(wx) : t('wx.noEntry')),
      ]),
    ], { sheen: true, onClick: () => Anchor.go('weather') });
  }

  // =========================================================================
  // QUIET, SUBORDINATE PIECES
  // =========================================================================
  function weatherStrip() {
    const wx = Store.derive.todayWeather();
    return UI.card([
      UI.el('div', { class: 'row between' }, [
        UI.el('div', { class: 'row gap3', style: { alignItems: 'center' } }, [
          UI.el('div', { style: { fontSize: '1.8rem', lineHeight: '1' } }, UI.weatherEmoji(wx || 'cloud')),
          UI.el('div', {}, [
            UI.el('div', { class: 'tile-lbl' }, t('dash.todayWeather')),
            UI.el('div', { class: 'b' }, wx ? UI.weatherName(wx) : t('wx.noEntry')),
          ]),
        ]),
        UI.frag(`<span style="width:20px;color:var(--ink-ghost)">${Icons.get('chevron')}</span>`),
      ]),
    ], { tight: true, sheen: true, onClick: () => Anchor.go('weather') });
  }

  function sleepTile() {
    const s = Store.derive.lastSleep();
    if (!s) {
      return UI.el('div', { class: 'tile glass-card', onclick: () => Anchor.go('sleep') }, [
        UI.el('div', { class: 'tile-lbl' }, t('dash.lastNight')),
        UI.el('div', { class: 'tile-val muted', style: { fontSize: '1.1rem' } }, t('dash.noSleepYet')),
        UI.el('div', { class: 'tile-sub' }, t('dash.connectToSee')),
      ]);
    }
    return UI.el('div', { class: 'tile glass-card', onclick: () => Anchor.go('sleep') }, [
      UI.el('div', { class: 'row between' }, [
        UI.el('div', { class: 'tile-lbl' }, t('dash.lastNight')),
        UI.frag(`<span style="width:20px;color:var(--ink-ghost)">${Icons.get('moon')}</span>`),
      ]),
      UI.el('div', { class: 'row gap3', style: { alignItems: 'center', marginTop: '4px' } }, [
        UI.frag(UI.ring(s.score, 100, { size: 64, stroke: 7, label: '', color: ['var(--a3)', 'var(--a1)'] })),
        UI.el('div', {}, [
          UI.el('div', { class: 'b' }, UI.fmt.dur(s.durationMin)),
          UI.el('div', { class: 'tiny soft' }, UI.fmt.temp(s.tempF) + ' · ' + (s.noiseDb != null ? Math.round(s.noiseDb) + 'dB' : '')),
        ]),
      ]),
    ]);
  }

  function energyTile() {
    const e = Store.derive.energyToday();
    const net = e.net;
    const state = net >= 2 ? t('en.charged') : net <= -2 ? t('en.runningLow') : t('en.steady');
    const color = net >= 2 ? 'var(--good)' : net <= -2 ? 'var(--bad)' : 'var(--warn)';
    return UI.el('div', { class: 'tile glass-card', onclick: () => Anchor.go('energy') }, [
      UI.el('div', { class: 'row between' }, [
        UI.el('div', { class: 'tile-lbl' }, t('dash.energyNow')),
        UI.frag(`<span style="width:20px;color:var(--ink-ghost)">${Icons.get('energy')}</span>`),
      ]),
      UI.el('div', { class: 'tile-val', style: { color, fontSize: '1.4rem', marginTop: '6px' } }, state),
      UI.el('div', { class: 'tile-sub' }, e.count ? (UI.fmt.signed(net) + ' ' + t('en.net').toLowerCase()) : t('en.noData')),
    ]);
  }

  function insightCard() {
    // Hidden until there's actually a pattern. Returns an empty node otherwise,
    // so a quiet "Anchor is still learning" line never crowds the dashboard.
    const wrap = UI.el('div');
    setTimeout(() => {
      const top = window.PatternDetective ? PatternDetective.topInsight() : null;
      if (!top) return; // stay invisible — nothing worth surfacing yet
      const card = UI.el('div', { class: 'insight glass-card', onclick: () => Anchor.go('patterns') }, [
        UI.el('div', { class: 'ins-glow' }),
        UI.el('div', { class: 'ins-kicker' }, [UI.frag(`<span style="width:15px">${Icons.get('spark')}</span>`), t('dash.topInsight')]),
        UI.el('div', { class: 'ins-text' }, top.text),
      ]);
      card.style.cursor = 'pointer';
      wrap.appendChild(card);
    }, 30);
    return wrap;
  }

  function experimentCard(exp) {
    const done = exp.logs ? exp.logs.length : 0;
    return UI.card([
      UI.el('div', { class: 'eyebrow' }, t('dash.continueExp')),
      UI.el('div', { class: 'b', style: { marginTop: '4px' } }, exp.title),
      UI.el('div', { class: 'row between gap3 mt2' }, [
        UI.el('div', { class: 'confbar' }, [UI.el('i', { style: { width: Math.min(100, (done / (exp.total || 14)) * 100) + '%' } })]),
        UI.el('div', { class: 'tiny soft nowrap' }, t('exp.dayN', { n: done, total: exp.total || 14 })),
      ]),
    ], { onClick: () => Anchor.go('experiments') });
  }

  function quickLogCard() {
    const item = (icon, label, id) => UI.el('button', { class: 'col center gap2 glass-card card-tight', style: { flex: '1', borderRadius: 'var(--r-md)' }, onclick: () => Anchor.go(id) }, [
      UI.frag(`<span style="width:24px;height:24px;color:var(--a1)">${Icons.get(icon)}</span>`),
      UI.el('span', { class: 'tiny b' }, label),
    ]);
    return UI.el('div', {}, [
      UI.el('div', { class: 'eyebrow', style: { margin: '0 4px 8px' } }, t('dash.quickLog')),
      UI.el('div', { class: 'row gap2' }, [
        item('checkin', t('dash.logMood'), 'checkin'),
        item('energy', t('dash.logEnergy'), 'energy'),
        item('journal', t('dash.logJournal'), 'journal'),
        item('lab', t('dash.logExperiment'), 'experiments'),
      ]),
    ]);
  }

  // =========================================================================
  // AI BRIEFING — the API, visibly at work. Summarizes the user's sleep, mood,
  // energy, the latest pattern, their values and the tasks they set down at
  // wind-down into a short morning briefing + today's focus. Cached per day.
  // Used as the dashboard hero in the morning (see buildHero).
  // =========================================================================
  let _briefingInFlight = false;

  function aiBriefingCard() {
    const card = UI.card([]);
    const cache = Store.get('session.briefing', null);
    if (cache && cache.date === Store.today() && cache.data) paintBriefing(card, cache.data);
    else if (Store.derive.historyDays() >= 1 && window.LLM && LLM.configured()) generateBriefing(card);
    else paintBriefingEmpty(card);
    return card;
  }

  function briefHeader(rightEl) {
    return UI.el('div', { class: 'row between', style: { alignItems: 'center' } }, [
      UI.el('div', { class: 'ins-kicker', style: { margin: 0 } }, [
        UI.frag('<span style="width:15px">' + Icons.get('spark') + '</span>'),
        t('brief.title'),
        UI.el('span', { class: 'badge calm', style: { marginLeft: '6px' } }, t('brief.tag')),
      ]),
      rightEl || null,
    ]);
  }

  function paintBriefingEmpty(card) {
    UI.clear(card);
    card.appendChild(briefHeader());
    card.appendChild(UI.el('div', { class: 'small soft mt2' }, t('brief.empty')));
  }

  async function generateBriefing(card) {
    if (_briefingInFlight) return;
    _briefingInFlight = true;
    UI.clear(card);
    card.appendChild(briefHeader());
    card.appendChild(UI.el('div', { class: 'row gap2 mt3', style: { alignItems: 'center' } }, [UI.thinking(), UI.el('span', { class: 'small soft' }, t('brief.generating'))]));
    try {
      const data = await LLM.json(briefingPrompt(briefingContext()), { lang: Store.get('settings.lang'), temperature: 0.6 });
      Store.set('session.briefing', { date: Store.today(), data });
      paintBriefing(card, data);
    } catch (e) {
      UI.clear(card);
      card.appendChild(briefHeader());
      card.appendChild(UI.el('button', { class: 'small', style: { color: 'var(--a1)', marginTop: '10px' }, onclick: () => generateBriefing(card) }, t('brief.failed')));
    } finally { _briefingInFlight = false; }
  }

  function paintBriefing(card, data) {
    UI.clear(card);
    card.appendChild(briefHeader(UI.el('button', { class: 'icon-btn', style: { width: '32px', height: '32px', fontSize: '1rem' }, onclick: (e) => { e.stopPropagation(); Store.set('session.briefing', null); generateBriefing(card); } }, '⟳')));
    card.appendChild(UI.el('div', { class: 'mt2', style: { lineHeight: '1.55' } }, data.summary || ''));
    const focus = (data.focus || []).slice(0, 3);
    if (focus.length) {
      card.appendChild(UI.el('div', { class: 'eyebrow mt3' }, t('brief.focus')));
      const list = UI.el('div', { class: 'col gap2 mt2' });
      focus.forEach(f => list.appendChild(focusRow(String(f))));
      card.appendChild(list);
    }
    if (data.closing) card.appendChild(UI.el('div', { class: 'small soft mt3', style: { fontStyle: 'italic' } }, data.closing));
    card.appendChild(UI.el('div', { class: 'tiny muted mt2 row gap1', style: { alignItems: 'center' } }, [
      UI.frag('<span style="width:13px;height:13px;display:inline-flex">' + Icons.get('spark') + '</span>'),
      t('brief.poweredBy'),
    ]));
  }

  function focusRow(text) {
    const row = UI.el('button', { class: 'lrow tap', style: { width: '100%', textAlign: 'left', borderRadius: 'var(--r-sm)' } }, [
      UI.frag('<span class="lr-ico" style="width:30px;height:30px;font-size:0.9rem">' + Icons.get('target') + '</span>'),
      UI.el('div', { class: 'lr-body' }, [UI.el('div', { class: 'small' }, text)]),
      UI.frag('<span style="width:18px;color:var(--ink-ghost)">' + Icons.get('check') + '</span>'),
    ]);
    row.onclick = () => { row.style.opacity = '0.5'; row.style.textDecoration = 'line-through'; UI.haptic('success'); UI.toast(t('brief.doneTask'), 'good'); };
    return row;
  }

  function briefingContext() {
    const s = Store.derive.lastSleep();
    const m = Store.derive.dayMood(Store.today()) || Store.derive.dayMood(Store.daysAgoKey(1));
    const e = Store.derive.energyToday();
    const top = window.PatternDetective ? PatternDetective.topInsight() : null;
    const dec = Store.decompress.all().slice(-1)[0];
    return {
      name: Store.profile.name(), sleep: s, mood: m, energy: e,
      insight: top && top.text, tasks: (dec && dec.buckets && dec.buckets.act) || [],
      values: Store.values.all().map(v => v.name), streak: Store.streak(),
    };
  }

  function briefingPrompt(c) {
    return 'You are giving ' + c.name + ' a short morning briefing. Recent data:\n' +
      '- Last night sleep: ' + (c.sleep ? (Math.round((c.sleep.durationMin || 0) / 60) + 'h, score ' + c.sleep.score + ', room ' + Math.round(c.sleep.tempF) + '°F') : 'no data') + '\n' +
      '- Recent mood: ' + (c.mood ? ('valence ' + c.mood.valence.toFixed(1) + ' (' + c.mood.weather + ')') : 'no data') + '\n' +
      '- Energy balance today: ' + (c.energy.count ? ((c.energy.net > 0 ? '+' : '') + c.energy.net) : 'not logged') + '\n' +
      '- Streak: ' + c.streak + ' days\n' +
      '- Pattern Anchor noticed: ' + (c.insight || 'none yet') + '\n' +
      '- Their values: ' + (c.values.join(', ') || 'unset') + '\n' +
      '- Tasks they set down last night to act on: ' + (c.tasks.length ? c.tasks.join('; ') : 'none') + '\n\n' +
      'Write a warm, concise, NON-clinical morning briefing as JSON ONLY:\n' +
      '{ "summary": "<2-3 sentences reflecting how they are doing and what today might hold, grounded in the data>",\n' +
      '  "focus": ["<up to 3 small concrete focuses/tasks for today — fold in their set-down tasks and values>"],\n' +
      '  "closing": "<one short encouraging line>" }';
  }

  Anchor.register({ id: 'home', labelKey: 'nav.home', icon: 'home', order: 10, tab: true, render });
})();
