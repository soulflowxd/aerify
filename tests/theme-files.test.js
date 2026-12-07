'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');

const COLOR_INI = read('color.ini');
const USER_CSS = read('user.css');
const THEME_JS = read('theme.js');

// ---------- helpers ----------

/** Parse an ini file into { section: { key: value } }. */
function parseIni(source) {
  const sections = {};
  let current = null;
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.replace(/[;#].*$/, '').trim();
    if (!line) continue;
    const header = line.match(/^\[(.+)\]$/);
    if (header) {
      current = header[1].trim();
      sections[current] = {};
      continue;
    }
    const pair = line.match(/^([^=]+?)\s*=\s*(.*)$/);
    if (pair && current) sections[current][pair[1].trim()] = pair[2].trim();
  }
  return sections;
}

/** WCAG 2.x relative luminance of a 6-digit hex colour. */
function luminance(hex) {
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Replace CSS comments with blank space of the same shape so offsets and line numbers survive. */
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

const CSS = stripComments(USER_CSS);
const schemes = parseIni(COLOR_INI);

// ---------- color.ini ----------

test('color.ini defines both Aero and Aero Night schemes', () => {
  assert.ok(schemes.Aero, 'missing [Aero]');
  assert.ok(schemes['Aero Night'], 'missing [Aero Night]');
});

test('color.ini schemes have the same keys', () => {
  const day = Object.keys(schemes.Aero).sort();
  const night = Object.keys(schemes['Aero Night']).sort();
  assert.ok(day.length > 0);
  assert.deepEqual(night, day);
});

test('every color.ini value is 6 hex digits', () => {
  const bad = [];
  for (const [section, keys] of Object.entries(schemes)) {
    for (const [key, value] of Object.entries(keys)) {
      if (!/^[0-9A-Fa-f]{6}$/.test(value)) bad.push(`[${section}] ${key} = ${value}`);
    }
  }
  assert.deepEqual(bad, [], `invalid colours:\n${bad.join('\n')}`);
});

for (const scheme of ['Aero', 'Aero Night']) {
  test(`[${scheme}] text and subtext reach 4.5:1 on main, sidebar and player`, () => {
    const colors = schemes[scheme];
    const failures = [];
    for (const fg of ['text', 'subtext']) {
      for (const bg of ['main', 'sidebar', 'player']) {
        const ratio = contrast(colors[fg], colors[bg]);
        if (!(ratio >= 4.5)) failures.push(`${fg} on ${bg}: ${ratio.toFixed(2)}:1`);
      }
    }
    assert.deepEqual(failures, [], `low contrast:\n${failures.join('\n')}`);
  });
}

// ---------- user.css: structure ----------

test('user.css braces balance', () => {
  let depth = 0;
  // Ignore braces inside quoted strings.
  const css = CSS.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');
  for (let i = 0; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      assert.ok(depth >= 0, `unexpected "}" on line ${lineOf(css, i)}`);
    }
  }
  assert.equal(depth, 0, 'unclosed "{"');
});

test('every --spice-* variable used in user.css is defined in color.ini', () => {
  const defined = new Set(Object.keys(schemes.Aero));
  const missing = new Set();
  for (const match of CSS.matchAll(/--spice-(?:rgb-)?([a-z0-9-]+)/g)) {
    if (!defined.has(match[1])) missing.add(match[0]);
  }
  assert.deepEqual([...missing], [], `undefined colours: ${[...missing].join(', ')}`);
});

test('user.css includes accessibility media queries and focus styles', () => {
  for (const needle of ['prefers-reduced-motion', 'prefers-reduced-transparency', 'forced-colors', ':focus-visible']) {
    assert.ok(CSS.includes(needle), `missing ${needle}`);
  }
});

test('user.css has no hashed Spotify class selectors', () => {
  const hashed = [];
  for (const match of CSS.matchAll(/\.([A-Za-z0-9_]{20})(?![A-Za-z0-9_-])/g)) {
    const token = match[1];
    if (/[a-z]/.test(token) && /[A-Z]/.test(token)) hashed.push(`line ${lineOf(CSS, match.index)}: .${token}`);
  }
  assert.deepEqual(hashed, [], `hashed selectors:\n${hashed.join('\n')}`);
});

test('user.css loads no remote resources', () => {
  assert.doesNotMatch(CSS, /url\(\s*['"]?\s*(?:https?:)?\/\//i, 'remote url() found');
  assert.doesNotMatch(CSS, /@import/i, '@import found');
});

test('user.css does not use body::before or body::after', () => {
  assert.doesNotMatch(CSS, /body\s*::?(?:before|after)\b/i);
});

test('user.css targets the key Spotify and Aerify anchors', () => {
  const anchors = [
    '#global-nav-bar',
    '#Desktop_LeftSidebar_Id',
    '#Desktop_PanelContainer_Id',
    'now-playing-bar',
    'control-button-playpause',
    '.aerify-nav',
    '.aerify-greeting',
  ];
  const missing = anchors.filter((anchor) => !CSS.includes(anchor));
  assert.deepEqual(missing, [], `missing anchors: ${missing.join(', ')}`);
});

// ---------- user.css: spacing grid ----------

test('user.css padding, margin and gap px values are 0, 4 or multiples of 8', () => {
  const SPACING = /^(?:padding|margin)(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?$|^(?:row-|column-|grid-)?gap$/;
  const violations = [];
  // Innermost { ... } blocks are declaration blocks, including those nested in @media / @container.
  for (const block of CSS.matchAll(/\{([^{}]*)\}/g)) {
    const bodyStart = block.index + 1;
    let offset = 0;
    for (const decl of block[1].split(';')) {
      const colon = decl.indexOf(':');
      if (colon !== -1) {
        const prop = decl.slice(0, colon).trim().toLowerCase();
        if (SPACING.test(prop)) {
          const value = decl.slice(colon + 1);
          for (const px of value.matchAll(/(-?\d*\.?\d+)px\b/g)) {
            const n = Math.abs(Number(px[1]));
            if (!(n === 0 || n === 4 || n % 8 === 0)) {
              const line = lineOf(CSS, bodyStart + offset + colon);
              violations.push(`line ${line}: ${prop}:${value.trim()} (${px[0]})`);
            }
          }
        }
      }
      offset += decl.length + 1;
    }
  }
  assert.deepEqual(violations, [], `off-grid spacing:\n${violations.join('\n')}`);
});

// ---------- theme.js ----------

test('theme.js passes node --check', () => {
  const result = spawnSync(process.execPath, ['--check', path.join(ROOT, 'theme.js')], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
});

test('theme.js makes no network, playback or storage calls', () => {
  const forbidden = ['fetch(', 'XMLHttpRequest', '.play(', '.pause(', 'localStorage'];
  const found = forbidden.filter((needle) => THEME_JS.includes(needle));
  assert.deepEqual(found, [], `forbidden calls: ${found.join(', ')}`);
});

// ---------- rendered contrast (added after review) ----------

const hexToRgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
const rgbToHex = (rgb) => rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
/** Paint `top` at `alpha` over `bottom` (both hex). */
const over = (top, alpha, bottom) => rgbToHex(hexToRgb(top).map((c, i) => c * alpha + hexToRgb(bottom)[i] * (1 - alpha)));

for (const scheme of ['Aero', 'Aero Night']) {
  test(`[${scheme}] text and subtext reach 4.5:1 on selected-row`, () => {
    const c = schemes[scheme];
    for (const fg of ['text', 'subtext']) {
      const ratio = contrast(c[fg], c['selected-row']);
      assert.ok(ratio >= 4.5, `${fg} on selected-row: ${ratio.toFixed(2)}:1`);
    }
  });

  test(`[${scheme}] text stays readable on glass over the brightest backdrop`, () => {
    const c = schemes[scheme];
    const glass = USER_CSS.match(/--aero-glass:\s*linear-gradient\(180deg, rgba\(255, 255, 255, ([0-9.]+)\)[^;]*rgba\(var\(--spice-rgb-main\), ([0-9.]+)\);/);
    assert.ok(glass, 'could not read --aero-glass');
    const [gloss, tint] = [Number(glass[1]), Number(glass[2])];
    const surface = over('ffffff', gloss, over(c.main, tint, c['backdrop-top']));
    for (const fg of ['text', 'subtext']) {
      const ratio = contrast(c[fg], surface);
      assert.ok(ratio >= 4.5, `${fg} on glass #${surface}: ${ratio.toFixed(2)}:1`);
    }
  });

  test(`[${scheme}] dark text and white icons read on the green orbs`, () => {
    const c = schemes[scheme];
    for (const bg of ['button', 'button-deep']) {
      const ratio = contrast(c.shadow, c[bg]);
      assert.ok(ratio >= 4.5, `shadow text on ${bg}: ${ratio.toFixed(2)}:1`);
    }
    const icon = contrast('ffffff', c['button-deep']);
    assert.ok(icon >= 3, `white icon on button-deep: ${icon.toFixed(2)}:1`);
  });
}

test('preview/mock.css colours match the Aero scheme in color.ini', () => {
  const mock = read('preview/mock.css');
  const stale = [];
  for (const [key, value] of Object.entries(schemes.Aero)) {
    const m = mock.match(new RegExp(`--spice-${key}: *#([0-9a-fA-F]{6})`));
    if (!m || m[1].toLowerCase() !== value.toLowerCase()) stale.push(`${key}: mock ${m ? m[1] : 'missing'}, ini ${value}`);
    const rgb = mock.match(new RegExp(`--spice-rgb-${key}: *([0-9, ]+);`));
    if (!rgb || rgb[1].replace(/\s/g, '') !== hexToRgb(value).join(',')) stale.push(`rgb-${key}: mock ${rgb ? rgb[1] : 'missing'}`);
  }
  assert.deepEqual(stale, [], `preview/mock.css is out of date:\n${stale.join('\n')}`);
});

test('user.css does not inset #main to fake a window frame', () => {
  assert.doesNotMatch(CSS, /#main\s*\{[^}]*margin(?:-top)?\s*:/i);
});

test('play orb centres its icon and stays inside the transport capsule', () => {
  // Encore's play button has a fixed 32px inner span. Painted as an orb, or left at its
  // size inside a larger button, it shows as a second off-centre orb (seen live on 1.3.12).
  // The same button renders in the player bar and in the mini player, so nothing is scoped.
  const blocks = [...CSS.matchAll(/([^{}]*button\[data-testid="control-button-playpause"\][^{}]*)\{([^}]*)\}/g)];
  assert.ok(blocks.length > 0, 'missing the play button rules');
  for (const [, , body] of blocks) {
    assert.doesNotMatch(body, /margin[^:;]*:[^;]*-\d/, 'a negative margin pushes the orb out of the capsule');
  }
  const own = blocks.find(([, sel]) => sel.trim() === 'button[data-testid="control-button-playpause"]');
  assert.ok(own, 'missing the unscoped play button rule');
  assert.match(own[2], /place-items:\s*center/);
  const inner = blocks.find(([, sel]) => sel.trim() === 'button[data-testid="control-button-playpause"] > span');
  assert.ok(inner, 'missing the unscoped rule that resets Encore\'s inner span');
  assert.match(inner[2], /background:\s*transparent/);
  assert.match(inner[2], /width:\s*100%/);
  assert.match(inner[2], /height:\s*100%/);
  // Every rule that paints or animates a primary button's inner span must skip the play button.
  const spanRules = [...CSS.matchAll(/([^{}]*button\[data-encore-id="buttonPrimary"\][^{}]*>\s*span[^{}]*)\{/g)].map((m) => m[1].trim());
  assert.ok(spanRules.length > 0, 'expected the card play-orb rules');
  for (const sel of spanRules) {
    assert.match(sel, /:not\(\[data-testid="control-button-playpause"\]\)/, `${sel} also paints the play button's inner span`);
  }
});

test('selected filter chips show the orb, not Encore\'s white inner fill', () => {
  // Encore's legacy chip puts its fill (white when selected) on an inner span.
  const rule = CSS.match(/\[data-encore-id="chip"\]\s*>\s*\[class\*="legacy-chip__inner"\]\s*\{([^}]*)\}/);
  assert.ok(rule, 'missing the rule that clears the chip\'s inner fill');
  assert.match(rule[1], /background:\s*transparent/);
  assert.match(CSS, /\[data-encore-id="chip"\]\[aria-checked="true"\]/, 'selected chips use aria-checked');
});
