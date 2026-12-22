/* ==========================================================================
   ZenyTrade, shared shell
     shell="app"    → icon rail (desktop) + drawer & 6-tab bar (mobile),
                      edge-to-edge, no footer
     shell="public" → marketing header + footer
     shell="bare"   → auth pages
   Everything here is mock. No network calls, no real auth, no real money.
   ========================================================================== */
(function () {
  'use strict';

  var BODY = document.body;
  var PAGE = BODY.dataset.page || '';
  var ACTIVE = BODY.dataset.nav || PAGE;   /* sub-pages keep their parent tab lit */
  var SHELL = BODY.dataset.shell || 'app';
  var ROOT = BODY.dataset.root || './';

  /* pages are served without the .html extension (see vercel.json) */
  function href(p) { return p; }
  function ic(n, c) { return '<i data-lucide="' + n + '" class="' + (c || 'i') + '"></i>'; }

  /* Brand marks were dropped from Lucide, so those come from Simple Icons. */
  function brandIcon(slug, hex) {
    return '<img class="brand-ic" src="https://cdn.simpleicons.org/' + slug + '/' + hex +
           '" alt="" width="16" height="16" loading="lazy">';
  }
  window.orbisBrandIcon = brandIcon;

  /* the mark is a wordmark, so it is type, not an image */
  function logo(cls) {
    return '<a class="logo ' + (cls || '') + '" href="' + href('/trade') +
           '" aria-label="ZenyTrade"><span class="logo-word">zeny<span class="flow">trade</span></span></a>';
  }

  /* ============================================================= sound === */
  var SOUND_KEY = 'orbisflow-sound';
  var audio;

  function soundOn() {
    try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch (e) { return true; }
  }
  function setSound(on) {
    try { localStorage.setItem(SOUND_KEY, on ? 'on' : 'off'); } catch (e) {}
    document.querySelectorAll('[data-sound-switch]').forEach(function (sw) {
      sw.classList.toggle('on', on);
      sw.setAttribute('aria-checked', String(on));
    });
  }

  /* short synthesised tones, no audio files to ship or fail to load */
  function beep(kind) {
    if (!soundOn()) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      var notes = kind === 'win'  ? [[660, 0], [880, 0.12]]
                : kind === 'lose' ? [[400, 0], [300, 0.14]]
                : [[760, 0]];
      notes.forEach(function (n) {
        var o = audio.createOscillator(), g = audio.createGain();
        o.type = 'sine';
        o.frequency.value = n[0];
        var t = audio.currentTime + n[1];
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.16, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g); g.connect(audio.destination);
        o.start(t); o.stop(t + 0.18);
      });
    } catch (e) {}
  }
  window.orbisBeep = beep;
  window.orbisSoundOn = soundOn;

  /* ============================================================= theme === */
  var THEME_KEY = 'orbisflow-theme';
  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') || 'dark';
  }
  function setTheme(t) {
    var dark = t === 'dark';
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
    document.querySelectorAll('[data-theme-icon]').forEach(function (b) {
      b.innerHTML = ic(dark ? 'sun' : 'moon');
    });
    document.querySelectorAll('[data-theme-switch]').forEach(function (sw) {
      sw.classList.toggle('on', dark);
      sw.setAttribute('aria-checked', String(dark));
    });
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    });
    drawIcons();
    if (window.orbisChartTheme) window.orbisChartTheme();
  }
  window.orbisSetTheme = setTheme;

  /* desktop only, on phones the switch lives in the drawer */
  function themeBtn() {
    return '<button class="icon-btn hide-mobile" data-theme-toggle data-theme-icon aria-label="Switch theme">' +
           ic(currentTheme() === 'dark' ? 'sun' : 'moon') + '</button>';
  }

  /* ========================================================== accounts === */
  /* the active account sits in a card in the top bar; the chevron opens a
     centred modal to switch between them */
  var ACCOUNTS = [
    { id: 'demo', label: 'Demo account', short: 'Demo', amount: 'KSh 100,000', num: 100000, icon: 'flask-conical' },
    { id: 'real', label: 'Real account', short: 'Real', amount: 'KSh 0.00',      num: 0,       icon: 'wallet' }
  ];
  /* Set to true to offer the demo account again. While false, only the
     real account is listed and a saved "demo" choice is ignored. */
  var DEMO_ENABLED = true;
  if (!DEMO_ENABLED) ACCOUNTS = ACCOUNTS.filter(function (x) { return x.id !== 'demo'; });
  /* Real is where everyone starts; switching to Demo is remembered */
  var ACCOUNT_KEY = 'zenytrade-account';
  var DEMO_BAL_KEY = 'zenytrade-demo-balance';
  var activeAccount = 'real';
  try { if (DEMO_ENABLED && localStorage.getItem(ACCOUNT_KEY) === 'demo') activeAccount = 'demo'; } catch (e) {}
  /* the account card belongs where money is at stake */
  var ACCOUNT_PAGES = ['trade', 'markets', 'positions'];

  function accountCardHTML() {
    var a = ACCOUNTS.filter(function (x) { return x.id === activeAccount; })[0];
    return '<button class="acct-card" data-modal="account" aria-haspopup="dialog">' +
      '<img class="acct-flag" src="https://flagcdn.com/w40/ke.png" alt="KES" title="Kenyan shilling">' +
      '<span class="acct-card-tx"><small>' + a.short + '</small><b class="num">' + a.amount + '</b></span>' +
      ic('chevron-down', 'i-sm') + '</button>';
  }

  function setAccount(id) {
    if (id === 'demo' && !DEMO_ENABLED) id = 'real';
    activeAccount = id;
    try { localStorage.setItem(ACCOUNT_KEY, id); } catch (e) {}
    var host = document.querySelector('.hdr-right');
    if (host) {
      var old = host.querySelector('.acct-card');
      if (old) old.outerHTML = accountCardHTML();
      drawIcons();
    }
    document.dispatchEvent(new CustomEvent('orbis:account', { detail: { id: id } }));
  }

  /* what the active account can stake, as a number */
  function balanceOf(id) {
    var a = ACCOUNTS.filter(function (x) { return x.id === (id || activeAccount); })[0];
    return a ? Number(a.num) || 0 : 0;
  }

  window.orbisAccounts = ACCOUNTS;
  window.orbisActiveAccount = function () { return activeAccount; };
  window.orbisSetAccount = setAccount;

  /* with the API connected: the real balances into the account card, and the
     person into the drawer */
  /* amounts are in shillings by the time they reach the page (api.js) */
  function money(n) {
    n = Number(n) || 0;
    var a = Math.abs(n), dp = a >= 100 ? 0 : 2;
    return (n < 0 ? '-' : '') + 'KSh ' + a.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
  }
  function applyAccounts(list) {
    (list || []).forEach(function (a) {
      if (a.kind === 'demo') return; /* the demo balance lives in this browser, never on the server */
      var mine = ACCOUNTS.filter(function (x) { return x.id === a.kind; })[0];
      if (mine) { mine.amount = money(a.balance); mine.num = Number(a.balance) || 0; }
    });
    setAccount(activeAccount);
  }
  /* +254712345412 → +254 7** *** 412 */
  function maskPhone(phone) {
    var d = String(phone || '').replace(/\D/g, '');
    if (d.length < 7) return '';
    var cc = d.length > 10 ? d.slice(0, d.length - 9) : '';
    var rest = d.slice(cc.length);
    return (cc ? '+' + cc + ' ' : '') + rest.slice(0, rest.charAt(0) === '0' ? 2 : 1) + '** *** ' + rest.slice(-3);
  }
  /* orinadeon@gmail.com → or*******@gmail.com */
  function maskEmail(email) {
    var e = String(email || ''), at = e.indexOf('@');
    if (at < 1) return '';
    var user = e.slice(0, at);
    return user.slice(0, Math.min(2, user.length - 1)) + new Array(Math.max(3, user.length - 1)).join('*') + e.slice(at);
  }
  function applyProfile(p) {
    if (!p) return;
    var name = p.name || p.email || 'Your account';
    var initials = name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0].toUpperCase(); }).join('');
    /* the menu shows the phone and email part-hidden, so a screen share or a
       glance over the shoulder gives neither away */
    document.querySelectorAll('[data-me-name]').forEach(function (el) { el.textContent = maskPhone(p.phone) || 'Your account'; });
    document.querySelectorAll('[data-me-email]').forEach(function (el) { el.textContent = maskEmail(p.email); });
    document.querySelectorAll('[data-me-initials]').forEach(function (el) { el.textContent = initials || '?'; });
  }
  function refreshAccount() {
    if (!signedIn()) return Promise.resolve();
    var s = OrbisAPI.session();
    if (s && s.profile) applyProfile(s.profile);
    return Promise.all([
      OrbisAPI.get('/accounts').then(applyAccounts),
      OrbisAPI.get('/me').then(function (p) { if (p) { OrbisAPI.setProfile(p); applyProfile(p); } })
    ]).catch(function () {});
  }
  window.orbisRefreshAccount = refreshAccount;
  window.orbisBalance = balanceOf;
  /* a trade moved the money: the card, and anything listening, follow */
  window.orbisSetBalance = function (kind, amount) {
    var a = ACCOUNTS.filter(function (x) { return x.id === kind; })[0];
    if (!a || amount == null || isNaN(amount)) return;
    a.amount = money(amount);
    a.num = Number(amount);
    if (kind === 'demo') { try { localStorage.setItem(DEMO_BAL_KEY, String(a.num)); } catch (e) {} }
    setAccount(activeAccount);
  };
  /* the demo balance picks up where it was left */
  (function () {
    try {
      var v = Number(localStorage.getItem(DEMO_BAL_KEY));
      var d = ACCOUNTS.filter(function (x) { return x.id === 'demo'; })[0];
      if (d && isFinite(v) && localStorage.getItem(DEMO_BAL_KEY) !== null) { d.num = v; d.amount = money(v); }
    } catch (e) {}
  })();

  /* ============================================================== nav ==== */
  /* these six are the bottom tab bar and the desktop rail, and so are
     deliberately absent from the drawer, which carries everything else */
  var NAV = [
    { id: 'trade',     label: 'Trade',     icon: 'chart-candlestick', url: '/trade' },
    { id: 'markets',   label: 'Markets',   icon: 'layers',            url: '/markets' },
    { id: 'ai',        label: 'AI',        icon: 'bot',               url: '/ai' },
    { id: 'positions', label: 'Positions', icon: 'receipt-text',      url: '/positions' },
    { id: 'account',   label: 'Profile',   icon: 'user-round',        url: '/profile-details' }
  ];

  var DRAWER_GROUPS = [
    { h: 'Money', items: [
      ['Deposit',             'arrow-down-to-line', 'modal:deposit'],
      ['Withdraw',            'arrow-up-from-line', 'modal:withdraw'],
      ['Transaction history', 'receipt',            '/cashier'],
      ['Refer & earn',        'gift',               'modal:refer']
    ]},
    { h: 'Account', items: [
      ['Verification',     'badge-check', '/verification'],
      ['Security',         'shield',      '/security'],
      ['Payment methods',  'credit-card', '/payments'],
      ['Preferences',      'settings',    '/preferences']
    ]},
    { h: 'Trading tools', items: [
      ['Copy trading',      'users-round',   '/copy-trading'],
      ['Economic calendar', 'calendar-days', '/economic-calendar'],
      ['Market news',       'newspaper',     '/market-news'],
      ['Price alerts',      'bell-ring',     '/price-alerts'],
      ['Watchlists',        'star',          '/watchlists']
    ]},
    { h: 'Reports', items: [
      ['Statements',          'file-text',  '/positions'],
      ['Profit table',        'table',      '/profit-table'],
      ['Trade confirmations', 'file-check', '/trade-confirmations']
    ]},
    { h: 'Support', items: [
      ['Live chat',   'message-square', '/live-chat'],
      ['Contact us',  'mail',           '/contact']
    ]}
  ];

  /* Only pages that actually run the public shell belong here. Everything else
     lives inside the trading app and would drop a visitor into it sideways.
     Trade is the exception: the terminal is open to visitors. */
  var PUBLIC_NAV = [
    { id: 'trade',    label: 'Trade',    url: '/trade' },
    { id: 'academy',  label: 'Academy',  url: '/academy' },
    { id: 'newsroom', label: 'Newsroom', url: '/newsroom' },
    { id: 'about',    label: 'About',    url: '/about' },
    { id: 'contact-us', label: 'Contact', url: '/contact-us' },
    { id: 'privacy',  label: 'Privacy',  url: '/privacy' },
    { id: 'terms',    label: 'Terms',    url: '/terms' }
  ];

  /* ============================================================= rail ==== */
  function railHTML() {
    var items = NAV.map(function (n) {
      return '<a href="' + href(n.url) + '" class="rail-item ' + (ACTIVE === n.id ? 'active' : '') +
             '" title="' + n.label + '">' + ic(n.icon, 'i-lg') + '<span>' + n.label + '</span></a>';
    }).join('');

    return '<nav class="rail" aria-label="Sections">' +
      '<a class="rail-logo" href="' + href('/trade') + '" aria-label="ZenyTrade">' +
        '<span class="logo-word"><span class="flow">zt</span></span></a>' +
      '<div class="rail-items">' + items + '</div>' +
      '<div class="rail-foot">' +
        '<button class="rail-item" data-drawer-open title="More">' + ic('menu', 'i-lg') + '<span>More</span></button>' +
        '<button class="rail-item" data-theme-toggle title="Theme">' +
          '<span data-theme-icon>' + ic(currentTheme() === 'dark' ? 'sun' : 'moon', 'i-lg') + '</span>' +
          '<span>Theme</span></button>' +
        (GUEST
          ? '<a class="rail-item" href="' + href('/login') + '" title="Log in">' + ic('log-in', 'i-lg') + '<span>Log in</span></a>'
          : '<a class="rail-item rail-item-danger" href="' + href('/trade') + '" title="Log out" data-logout>' + ic('log-out', 'i-lg') + '<span>Log out</span></a>') +
      '</div></nav>';
  }

  /* =========================================================== drawer ==== */
  function drawerHTML() {
    var groups = DRAWER_GROUPS.map(function (g) {
      return '<div class="drawer-grp"><h4>' + g.h + '</h4>' + g.items.map(function (it) {
        var t = it[2], attr;
        if (!t) attr = ' href="#" data-mock="' + it[0] + '"';
        else if (t.indexOf('modal:') === 0) attr = ' href="#" data-modal="' + t.slice(6) + '"';
        else attr = ' href="' + href(t) + '"';
        return '<a' + attr + '>' + ic(it[1]) + it[0] + '</a>';
      }).join('') + '</div>';
    }).join('');

    return '<div class="scrim" data-drawer-close hidden></div>' +
      '<aside class="drawer" id="drawer" aria-label="Menu" aria-hidden="true">' +
        '<div class="drawer-hd">' + logo() +
          '<button class="icon-btn" data-drawer-close aria-label="Close menu">' + ic('x') + '</button>' +
        '</div>' +
        (GUEST
          ? '<a class="drawer-acct" href="' + SIGNUP + '">' +
              '<span class="avatar">' + ic('user-round-plus', 'i-sm') + '</span>' +
              '<div><b>Create your account</b><span>Free, and ready to trade in a minute</span></div></a>'
          : '<a class="drawer-acct" href="/profile-details">' +
              '<span class="avatar" data-me-initials>' + ic('user-round', 'i-sm') + '</span>' +
              '<div><b data-me-name>Your account</b><span data-me-email></span></div>' +
            '</a>') +
        '<div class="drawer-scroll">' + groups + '</div>' +
        /* pinned, so log out and the theme switch never need scrolling to */
        '<div class="drawer-foot">' +
          '<button class="drawer-act" data-sound-toggle>' +
            ic('volume-2') +
            '<span>Sound</span>' +
            '<span class="switch' + (soundOn() ? ' on' : '') +
              '" data-sound-switch role="switch" aria-checked="' + soundOn() + '"></span>' +
          '</button>' +
          '<button class="drawer-act" data-theme-toggle>' +
            '<span data-theme-icon>' + ic(currentTheme() === 'dark' ? 'sun' : 'moon') + '</span>' +
            '<span>Dark mode</span>' +
            '<span class="switch' + (currentTheme() === 'dark' ? ' on' : '') +
              '" data-theme-switch role="switch" aria-checked="' + (currentTheme() === 'dark') + '"></span>' +
          '</button>' +
          (GUEST
            ? '<a class="drawer-act" href="' + href('/login') + '">' + ic('log-in') + '<span>Log in</span></a>'
            : '<a class="drawer-act drawer-act-danger" href="' + href('/trade') + '" data-logout>' + ic('log-out') + '<span>Log out</span></a>') +
        '</div>' +
      '</aside>';
  }

  /* before signing in, the phone menu is a full-screen dark sheet: large
     links between hairlines, and the account buttons at the foot */
  function publicDrawerHTML() {
    var links = PUBLIC_NAV.map(function (n) {
      var on = ACTIVE === n.id;
      return '<a href="' + href(n.url) + '"' + (on ? ' class="active" aria-current="page"' : '') + '>' + n.label + '</a>';
    }).join('');

    return '<aside class="drawer drawer-full" id="drawer" aria-label="Menu" aria-hidden="true">' +
        '<div class="drawer-hd">' + logo() +
          '<button class="icon-btn" data-drawer-close aria-label="Close menu">' + ic('x', 'i-lg') + '</button>' +
        '</div>' +
        '<nav class="drawer-big">' + links + '</nav>' +
        '<div class="drawer-end">' +
          (signedIn()
            ? '<a class="drawer-pill" href="' + href('/trade') + '">Open trading</a>'
            : '<a class="drawer-pill" href="' + href('/signup') + '">Create free account</a>' +
              '<a class="drawer-link" href="' + href('/login') + '">Log in</a>') +
        '</div>' +
      '</aside>';
  }

  function signedIn() { return !!(window.OrbisAPI && OrbisAPI.connected && OrbisAPI.signedIn()); }

  /* the trading terminal is open to visitors: they can watch the chart and
     build a ticket, and trading, depositing or switching accounts asks them
     to create one first */
  var GUEST = SHELL === 'app' && BODY.hasAttribute('data-guest') &&
              !!(window.OrbisAPI && OrbisAPI.connected) && !signedIn();
  window.orbisGuest = function () { return GUEST; };
  var SIGNUP = '/signup?next=' + encodeURIComponent(location.pathname + location.search);

  /* =========================================================== header ==== */
  function headerHTML() {
    if (SHELL === 'bare') return '';

    if (SHELL === 'public') {
      var nav = PUBLIC_NAV.map(function (n) {
        var on = ACTIVE === n.id;
        return '<a href="' + href(n.url) + '"' + (on ? ' class="active" aria-current="page"' : '') + '>' +
               n.label + '</a>';
      }).join('');
      return '<header class="hdr"><div class="wrap hdr-in">' + logo() +
        '<nav class="hdr-nav">' + nav + '</nav>' +
        '<div class="hdr-right">' + themeBtn() +
          (signedIn()
            ? '<a class="btn btn-primary btn-sm hide-mobile" href="' + href('/trade') + '">Open trading</a>'
            : '<a class="btn btn-quiet btn-sm hide-mobile" href="' + href('/login') + '">Log in</a>' +
              '<a class="btn btn-primary btn-sm hide-mobile" href="' + href('/signup') + '">Create account</a>') +
          '<button class="icon-btn hide-desk" data-drawer-open aria-label="Open menu">' + ic('menu', 'i-lg') + '</button>' +
        '</div></div></header>';
    }

    var sub = BODY.dataset.title;
    var title = sub || (NAV.filter(function (n) { return n.id === ACTIVE; })[0] || { label: '' }).label;
    var full = !sub && ACCOUNT_PAGES.indexOf(ACTIVE) > -1;

    var lead = full
      ? '<button class="icon-btn hide-desk" data-drawer-open aria-label="Open menu">' + ic('menu', 'i-lg') + '</button>' +
        '<span class="hide-desk">' + logo() + '</span>'
      : '<a class="icon-btn" data-back-nav href="' + (BODY.dataset.backTo || '/trade') + '" aria-label="Back">' +
        ic('arrow-left', 'i-lg') + '</a>';

    return '<header class="hdr"><div class="hdr-in">' + lead +
      '<span class="hdr-page' + (full ? '' : ' hdr-page-always') + '">' + title + '</span>' +
      '<div class="hdr-right">' +
        (full && GUEST
          ? '<a class="btn btn-quiet btn-sm hide-mobile" href="' + href('/login') + '">Log in</a>' +
            '<a class="btn btn-primary btn-sm" href="' + SIGNUP + '">Create account</a>'
          : full ? accountCardHTML() : '') +
        (BODY.dataset.hdrAction
          ? '<button class="icon-btn" data-modal="' + BODY.dataset.hdrAction + '" aria-label="' +
            (BODY.dataset.hdrLabel || 'Details') + '">' + ic(BODY.dataset.hdrIcon || 'info') + '</button>'
          : '') +
        /* a page can put a person in the corner instead, the way live chat does */
        (BODY.dataset.hdrPerson || BODY.dataset.hdrPersonImg
          ? '<span class="hdr-person">' +
              (BODY.dataset.hdrPersonImg
                ? '<span class="agent agent-sm"><img src="' + BODY.dataset.hdrPersonImg +
                  '" alt=""><i class="agent-dot"></i></span>'
                : '<span class="avatar">' + BODY.dataset.hdrPerson + '</span>') +
              '<span class="hdr-person-tx"><b>' + (BODY.dataset.hdrPersonName || '') + '</b>' +
                '<span><i class="dotlive"></i>' + (BODY.dataset.hdrPersonStatus || 'Online') + '</span></span>' +
            '</span>'
          : '') +
        /* deposit only where money is actually at stake */
        (full && !GUEST ? '<button class="hdr-deposit" data-modal="deposit" aria-label="Deposit">' +
                  ic('arrow-down-to-line') + '</button>' : '') +
      '</div></div></header>';
  }

  function tabbarHTML() {
    return '<nav class="tabbar" aria-label="Primary">' + NAV.map(function (t) {
      return '<a href="' + href(t.url) + '" class="' + (ACTIVE === t.id ? 'active' : '') + '">' +
             ic(t.icon) + '<span>' + t.label + '</span></a>';
    }).join('') + '</nav>';
  }

  /* =========================================================== footer ==== */
  /* the footer stays small: the brand, a way into the terminal, the few
     links that are not already in the header, and the risk warning. Most
     visitors are on phones, so the links are thumb-sized tiles there and a
     plain row on desktop. */
  var FOOTER_LINKS = [
    ['Terms',   'file-text',      '/terms'],
    ['Privacy', 'shield',         '/privacy'],
    ['Contact', 'mail',           '/contact-us'],
    ['Status',  'activity',       '/status']
  ];
  function footerHTML() {
    if (SHELL !== 'public') return '';   /* the trading app carries no footer */
    return '<footer class="ftr"><div class="wrap">' +
      '<div class="ftr-top">' +
        '<div class="ftr-about">' + logo() +
          '<p>Binary options, stripped back to the six inputs that decide a trade.</p>' +
        '</div>' +
        '<a class="btn btn-primary ftr-cta" href="' + href(signedIn() ? '/trade' : '/signup') + '">' +
          (signedIn() ? 'Open trading' : 'Create free account') + ic('arrow-right', 'i-sm') + '</a>' +
      '</div>' +
      '<nav class="ftr-links" aria-label="Footer">' + FOOTER_LINKS.map(function (l) {
        return '<a href="' + href(l[2]) + '">' + ic(l[1], 'i-sm') + '<span>' + l[0] + '</span></a>';
      }).join('') + '</nav>' +
      '<p class="ftr-risk">' + ic('triangle-alert', 'i-sm') + '<span><b>Risk warning.</b> ' +
        'Binary options carry a high risk of losing money rapidly. Never trade with funds you ' +
        'cannot afford to lose.</span></p>' +
      '<div class="ftr-bottom">' +
        '<span>&copy; ' + new Date().getFullYear() + ' ZenyTrade Markets Ltd. · Nairobi</span>' +
        '<a href="mailto:support@obisflow.com">support@obisflow.com</a>' +
      '</div></div></footer>';
  }

  /* ============================================================ mount ==== */
  function mount(sel, html) {
    var el = document.querySelector(sel);
    if (el) el.outerHTML = html;
  }

  if (SHELL === 'app') {
    BODY.classList.add('app-shell');
    BODY.insertAdjacentHTML('afterbegin', railHTML() + drawerHTML());
  } else if (SHELL === 'public') {
    BODY.insertAdjacentHTML('afterbegin', publicDrawerHTML());
  }
  mount('#site-header', headerHTML());
  if (SHELL === 'app') setTimeout(refreshAccount, 0);
  mount('#site-footer', footerHTML());
  if (SHELL === 'app') {
    if (BODY.dataset.tabbar === 'hide') BODY.classList.add('no-tabbar');
    else BODY.insertAdjacentHTML('beforeend', tabbarHTML());
  }

  /* ============================================================ toast ==== */
  var toastEl;
  function toast(msg, icon) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = ic(icon || 'info', 'i-sm') + '<span>' + msg + '</span>';
    drawIcons();
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }
  window.orbisToast = toast;

  function setDrawer(open) {
    var d = document.getElementById('drawer');
    var s = document.querySelector('.scrim');
    if (!d) return;
    d.classList.toggle('open', open);
    d.setAttribute('aria-hidden', String(!open));
    if (s) s.hidden = !open;
    document.documentElement.style.overflow = open ? 'hidden' : '';
  }

  /* ================================================== global handlers ==== */
  /* a visitor who goes to trade, deposit or switch account signs up first;
     capture, so this runs before the page's own handlers */
  if (GUEST) {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-dir], #aRun, [data-modal="deposit"], [data-modal="withdraw"], ' +
                               '[data-modal="account"], [data-modal="refer"]');
      if (!t) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      veil('Create your account to trade');
      window.location.href = SIGNUP;
    }, true);
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-theme-toggle]')) {
      setTheme(currentTheme() === 'dark' ? 'light' : 'dark');
      return;
    }
    var back = e.target.closest('[data-back-nav]');
    if (back && history.length > 1 && document.referrer) {
      e.preventDefault();
      history.back();
      return;
    }
    if (e.target.closest('[data-sound-toggle]')) { setSound(!soundOn()); return; }
    if (e.target.closest('[data-drawer-open]')) { setDrawer(true); return; }
    if (e.target.closest('[data-drawer-close]')) { setDrawer(false); return; }

    var out = e.target.closest('[data-logout]');
    if (out && window.OrbisAPI && OrbisAPI.connected) {
      e.preventDefault();
      veil('Signing you out');
      OrbisAPI.post('/auth/logout').catch(function () {}).then(function () {
        OrbisAPI.clearSession();
        window.location.href = '/trade';
      });
      return;
    }

    /* "Continue with Google", signs straight into the demo account */
    var g = e.target.closest('[data-login]');
    if (g) {
      e.preventDefault();
      veil(g.dataset.loading || 'Signing you in');
      setTimeout(function () { window.location.href = href(g.dataset.login); }, 1100);
      return;
    }

    var m = e.target.closest('[data-mock]');
    if (m) { e.preventDefault(); toast(m.dataset.mock + ', not wired up yet', 'construction'); return; }

    var c = e.target.closest('[data-copy]');
    if (c) {
      e.preventDefault();
      var src = document.querySelector(c.dataset.copy);
      var text = src ? (src.value || src.textContent) : c.dataset.copy;
      if (navigator.clipboard) navigator.clipboard.writeText(text).catch(function () {});
      toast('Copied', 'check');
      return;
    }

    var grp = e.target.closest('.seg button, .pills .pill, .stake-row .chip, .ticket-seg button, .tf button');
    if (grp) {
      Array.prototype.forEach.call(grp.parentElement.children, function (ch) { ch.classList.remove('active'); });
      grp.classList.add('active');
      if (grp.dataset.panel) {
        var scope = grp.closest('[data-panels]') || document;
        scope.querySelectorAll('[data-panel-id]').forEach(function (p) {
          p.hidden = (p.dataset.panelId !== grp.dataset.panel);
        });
      }
      return;
    }

    var meth = e.target.closest('.method');
    if (meth && meth.parentElement) {
      meth.parentElement.querySelectorAll('.method').forEach(function (x) { x.classList.remove('active'); });
      meth.classList.add('active');
      return;
    }

    var sw = e.target.closest('.switch');
    if (sw) { sw.classList.toggle('on'); sw.setAttribute('aria-checked', String(sw.classList.contains('on'))); return; }

    var pv = e.target.closest('[data-reveal]');
    if (pv) {
      var field = document.querySelector(pv.dataset.reveal);
      if (field) {
        var showing = field.type === 'text';
        field.type = showing ? 'password' : 'text';
        pv.innerHTML = ic(showing ? 'eye' : 'eye-off', 'i-sm');
        drawIcons();
      }
    }
  });

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setDrawer(false); });

  document.addEventListener('submit', function (e) {
    var f = e.target.closest('form[data-mock-submit]');
    if (f) {
      e.preventDefault();
      /* work that ends on another page gets the loader, work that ends here
         gets a toast: a veil you cannot leave is worse than no feedback */
      if (f.dataset.go) {
        veil(f.dataset.loading || f.dataset.mockSubmit);
        setTimeout(function () { window.location.href = href(f.dataset.go); }, 1200);
      } else {
        toast(f.dataset.mockSubmit, 'check-circle-2');
      }
    }
  });

  /* ======================================================== navigation == */
  /* The bar is created synchronously on click, because the browser tears down
     this document's scripting as soon as the navigation starts, a deferred
     timer never runs. The "only when it is slow" part is a CSS animation-delay:
     nothing is painted for the first 150ms, so a quick switch shows nothing. */
  var navBar;

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a || a.target || a.hasAttribute('download')) return;
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    var to = a.getAttribute('href');
    if (!to || to.charAt(0) === '#' || /^[a-z]+:/i.test(to)) return;
    if (to === location.pathname + location.search) return;

    if (!navBar) {
      navBar = document.createElement('div');
      navBar.className = 'nav-progress';
      document.body.appendChild(navBar);
    }
    navBar.classList.remove('go');
    void navBar.offsetWidth;            /* restart the animation */
    navBar.classList.add('go');
  });

  /* coming back through the bfcache should not leave the bar stranded */
  window.addEventListener('pageshow', function () {
    if (navBar) navBar.classList.remove('go');
  });

  /* ==================================================== filter dropdown == */
  /* One horizontal row of choices was fine with three options and cramped with
     six. Every filter is a dropdown now; pages listen for 'fdrop:change'. */
  function closeDrops(except) {
    document.querySelectorAll('[data-fdrop]').forEach(function (d) {
      if (d === except) return;
      var m = d.querySelector('.fdrop-menu');
      if (m && !m.hidden) {
        m.hidden = true;
        d.querySelector('.fdrop-btn').setAttribute('aria-expanded', 'false');
      }
    });
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.fdrop-btn');
    if (btn) {
      var drop = btn.closest('[data-fdrop]');
      var menu = drop.querySelector('.fdrop-menu');
      var willOpen = menu.hidden;
      closeDrops(drop);
      menu.hidden = !willOpen;
      btn.setAttribute('aria-expanded', String(willOpen));
      return;
    }

    var opt = e.target.closest('.fdrop-opt');
    if (opt) {
      var d = opt.closest('[data-fdrop]');
      d.querySelectorAll('.fdrop-opt').forEach(function (o) { o.setAttribute('aria-selected', 'false'); });
      opt.setAttribute('aria-selected', 'true');

      var label = d.querySelector('.fdrop-val');
      if (label) label.innerHTML = opt.querySelector('.fdrop-tx').innerHTML;

      d.querySelector('.fdrop-menu').hidden = true;
      d.querySelector('.fdrop-btn').setAttribute('aria-expanded', 'false');

      /* options can drive panels directly, the way the segmented tabs did */
      if (opt.dataset.panel) {
        var scope = opt.closest('[data-panels]') || document;
        scope.querySelectorAll('[data-panel-id]').forEach(function (pn) {
          pn.hidden = (pn.dataset.panelId !== opt.dataset.panel);
        });
      }
      d.dispatchEvent(new CustomEvent('fdrop:change', { bubbles: true, detail: { value: opt.dataset.v } }));
      return;
    }

    closeDrops(null);
  });

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrops(null); });

  /* ============================================================ icons ==== */
  function drawIcons() {
    if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
  }
  if (window.lucide) drawIcons();
  else window.addEventListener('load', drawIcons);
  /* ============================================================= veil == */
  function veil(label) {
    var el = document.createElement('div');
    el.className = 'veil';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<span class="loader"></span><p class="veil-tx">' + label + '</p>';
    document.body.appendChild(el);
    document.documentElement.style.overflow = 'hidden';
    return el;
  }

  /* ============================================================== faq == */
  /* one answer open at a time: opening a question closes whichever was open.
     The shared name on <details> does this natively in newer browsers; this
     covers the rest */
  document.querySelectorAll('.faq details').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      d.closest('.faq').querySelectorAll('details[open]').forEach(function (o) {
        if (o !== d) o.open = false;
      });
    });
  });

  window.orbisVeil = veil;

  /* An action waiting on the server: the button that started it goes
     inactive and the loader takes the screen, with what is happening
     written under it. Returns done(), which puts both back. A navigation
     that ends the wait simply leaves the loader up until the page goes. */
  window.orbisBusy = function (btn, label) {
    if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
    var prev = document.documentElement.style.overflow;
    var v = veil(label || 'Working');
    var closed = false;
    return function done() {
      if (closed) return;
      closed = true;
      if (v.parentNode) v.remove();
      document.documentElement.style.overflow = prev;
      if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); }
    };
  };
  window.orbisIcons = drawIcons;
})();
