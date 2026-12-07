/*
 * Aerify: a Windows 7 Aero / Windows Media Player skin for Spotify (Spicetify theme).
 *
 * This script only adds presentation helpers. It never starts or changes playback
 * and makes no network requests.
 *   1. A glass shortcut panel at the top of the left sidebar (Home, Search, Your
 *      Library, Create playlist, Liked Songs) that uses Spotify's own navigation.
 *   2. A time-of-day greeting at the top of Home, using Spotify's own strings.
 *   3. Stable `aerify-*` classes on a few controls whose Spotify classes are hashed,
 *      so user.css does not depend on generated class names.
 */
(function aerifyModule(root) {
  'use strict';

  const FALLBACK_STRINGS = {
    'home.morning': 'Good morning',
    'home.afternoon': 'Good afternoon',
    'home.evening': 'Good evening',
    'view.web-player-home': 'Home',
    'navbar.search': 'Search',
    'navbar.your-library': 'Your Library',
    'contextmenu.create-playlist': 'Create playlist',
    'shared.library.entity-row.liked-songs.title': 'Liked Songs',
    'navbar.go-back': 'Go back',
    'navbar.go-forward': 'Go forward',
    'shared.library.filter.playlist': 'Playlists',
    'web-player.global-nav-bar.create-button.label': 'Create',
    'web-player.global-nav-bar.create-button.tooltip': 'Create a playlist, folder, or Jam',
  };

  /** Spotify string for `key`, or the English fallback when Spotify has none. */
  function t(key, spicetify) {
    try {
      const value = spicetify && spicetify.Locale && spicetify.Locale.get(key);
      if (typeof value === 'string' && value && value !== key) return value;
    } catch (_) { /* fall through */ }
    return FALLBACK_STRINGS[key] || key;
  }

  /** Locale key for the greeting shown at a given hour (0-23). */
  function greetingKey(hour) {
    if (hour >= 5 && hour < 12) return 'home.morning';
    if (hour >= 12 && hour < 18) return 'home.afternoon';
    return 'home.evening';
  }

  const NAV_ITEMS = [
    { id: 'home', route: '/', label: 'view.web-player-home', icon: 'M12 3 3 10.5V21h6.5v-6h5v6H21V10.5L12 3z' },
    { id: 'search', route: '/search', label: 'navbar.search', icon: 'M10.5 3a7.5 7.5 0 0 1 5.96 12.05l4.74 4.74-1.41 1.42-4.75-4.75A7.5 7.5 0 1 1 10.5 3zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z' },
    { id: 'library', route: '/collection', label: 'navbar.your-library', icon: 'M4 3h2v18H4V3zm5 0h2v18H9V3zm4.6.8 1.9-.6 5.4 17-1.9.6-5.4-17z' },
    { heading: true, label: 'shared.library.filter.playlist' },
    { id: 'create', action: 'create', label: 'contextmenu.create-playlist', icon: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7V4z' },
    { id: 'liked', route: '/collection/tracks', label: 'shared.library.entity-row.liked-songs.title', icon: 'M12 20.6 10.6 19.3C5.4 14.6 2 11.5 2 7.7 2 4.6 4.4 2.2 7.5 2.2c1.7 0 3.4.8 4.5 2.1 1.1-1.3 2.8-2.1 4.5-2.1 3.1 0 5.5 2.4 5.5 5.5 0 3.8-3.4 6.9-8.6 11.6L12 20.6z' },
  ];

  /** Whether the shortcut for `id` should be marked as the current page. */
  function isActive(id, pathname) {
    const path = (pathname || '/').replace(/\/+$/, '') || '/';
    switch (id) {
      case 'home': return path === '/';
      case 'search': return path === '/search' || path.startsWith('/search/');
      case 'liked': return path === '/collection/tracks';
      case 'library': return (path === '/collection' || path.startsWith('/collection/')) && path !== '/collection/tracks';
      default: return false;
    }
  }

  function start(win) {
    const doc = win.document;
    const sp = win.Spicetify;
    const history = sp.Platform.History;
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const currentPath = () => (history.location && typeof history.location.pathname === 'string' ? history.location.pathname : null);

    // Resolve Spotify's labels once; they only change on a language switch, which reloads the app.
    const LABELS = {
      back: [t('navbar.go-back', sp)],
      forward: [t('navbar.go-forward', sp)],
      create: [
        t('web-player.global-nav-bar.create-button.label', sp),
        t('web-player.global-nav-bar.create-button.tooltip', sp),
      ],
    };

    const icon = (d) => {
      const svg = doc.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      const path = doc.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', d);
      svg.appendChild(path);
      return svg;
    };

    const findByLabel = (scope, labels) => {
      if (!scope) return null;
      for (const button of scope.querySelectorAll('button[aria-label]')) {
        if (labels.includes(button.getAttribute('aria-label'))) return button;
      }
      return null;
    };

    const findCreateButton = () => findByLabel(doc.getElementById('global-nav-bar'), LABELS.create);

    function buildNav() {
      const nav = doc.createElement('nav');
      nav.className = 'aerify-nav';
      nav.setAttribute('aria-label', 'Aerify');
      for (const item of NAV_ITEMS) {
        if (item.heading) {
          const heading = doc.createElement('div');
          heading.className = 'aerify-nav__heading';
          heading.setAttribute('aria-hidden', 'true');
          heading.textContent = t(item.label, sp);
          nav.appendChild(heading);
          continue;
        }
        const label = t(item.label, sp);
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = `aerify-nav__item aerify-nav__item--${item.id}`;
        button.dataset.aerifyNav = item.id;
        button.setAttribute('aria-label', label);
        button.title = label;
        const orb = doc.createElement('span');
        orb.className = 'aerify-nav__orb';
        orb.appendChild(icon(item.icon));
        const text = doc.createElement('span');
        text.className = 'aerify-nav__label';
        text.textContent = label;
        button.append(orb, text);
        button.addEventListener('click', () => {
          if (item.action === 'create') {
            const target = findCreateButton();
            if (target) target.click();
          } else if (!isActive(item.id, currentPath())) {
            history.push(item.route);
          }
        });
        nav.appendChild(button);
      }
      return nav;
    }

    function syncActive(pathname) {
      for (const button of doc.querySelectorAll('.aerify-nav__item[data-aerify-nav]')) {
        if (typeof pathname === 'string' && isActive(button.dataset.aerifyNav, pathname)) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
      }
    }

    function ensureNav() {
      const sidebar = doc.getElementById('Desktop_LeftSidebar_Id');
      if (!sidebar) return;
      let nav = sidebar.firstElementChild;
      if (!nav || !nav.classList.contains('aerify-nav')) {
        const stale = sidebar.querySelector(':scope > .aerify-nav');
        if (stale) stale.remove();
        nav = buildNav();
        sidebar.prepend(nav);
        syncActive(currentPath());
      }
      // Only offer "Create playlist" while Spotify's own Create button exists to open.
      const create = nav.querySelector('[data-aerify-nav="create"]');
      const hasTarget = Boolean(findCreateButton());
      if (create && create.hidden === hasTarget) create.hidden = !hasTarget;
    }

    function ensureGreeting() {
      if (currentPath() !== '/') return;
      const home = doc.querySelector('[data-testid="home-page"]');
      if (!home) return;
      let heading = home.firstElementChild;
      if (!heading || !heading.classList.contains('aerify-greeting')) {
        heading = home.querySelector(':scope > .aerify-greeting') || doc.createElement('h1');
        heading.className = 'aerify-greeting';
        home.prepend(heading);
      }
      const text = t(greetingKey(new Date().getHours()), sp);
      if (heading.textContent !== text) heading.textContent = text;
    }

    let back = null;
    let forward = null;
    function tagControls() {
      if (back && back.isConnected && forward && forward.isConnected) return;
      const bar = doc.getElementById('global-nav-bar');
      back = findByLabel(bar, LABELS.back);
      forward = findByLabel(bar, LABELS.forward);
      if (back) back.classList.add('aerify-history', 'aerify-history--back');
      if (forward) forward.classList.add('aerify-history', 'aerify-history--forward');
    }

    let queued = false;
    const refresh = () => {
      queued = false;
      ensureNav();
      ensureGreeting();
      tagControls();
    };
    const schedule = () => {
      if (queued) return;
      queued = true;
      win.requestAnimationFrame(refresh);
    };

    doc.documentElement.classList.add('aerify');
    refresh();
    new win.MutationObserver(schedule).observe(doc.body, { childList: true, subtree: true });
    if (typeof history.listen === 'function') {
      history.listen((location) => {
        syncActive(location && location.pathname);
        schedule();
      });
    }
    // Keeps the greeting right when the hour changes on an idle Home page.
    win.setInterval(schedule, 5 * 60 * 1000);
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { greetingKey, isActive, t, NAV_ITEMS, FALLBACK_STRINGS };
    return;
  }

  if (root.__aerifyStarted) return;
  root.__aerifyStarted = true;
  let attempts = 0;
  (function waitForSpotify() {
    const sp = root.Spicetify;
    if (root.document && root.document.body && sp && sp.Platform && sp.Platform.History) {
      start(root);
    } else if (++attempts < 240) {
      root.setTimeout(waitForSpotify, 250);
    } else {
      root.console.warn('[Aerify] Spicetify.Platform.History never appeared; shortcuts and greeting are off.');
    }
  })();
})(typeof window !== 'undefined' ? window : globalThis);
