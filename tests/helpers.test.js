'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const THEME_JS = path.join(__dirname, '..', 'theme.js');
const { greetingKey, isActive, t, NAV_ITEMS, FALLBACK_STRINGS } = require(THEME_JS);

test('theme.js exports its helpers under Node', () => {
  assert.equal(typeof greetingKey, 'function');
  assert.equal(typeof isActive, 'function');
  assert.equal(typeof t, 'function');
  assert.ok(Array.isArray(NAV_ITEMS));
  assert.equal(typeof FALLBACK_STRINGS, 'object');
});

test('loading theme.js under Node does not start the DOM code', () => {
  // If the browser branch ran, it would poll for Spotify with setTimeout forever
  // and this process would never exit.
  const result = spawnSync(process.execPath, ['-e', `require(${JSON.stringify(THEME_JS)})`], {
    encoding: 'utf8',
    timeout: 5000,
  });
  assert.equal(result.error, undefined, `child process failed: ${result.error}`);
  assert.equal(result.status, 0, result.stderr);
});

test('greetingKey picks the greeting at the hour boundaries', () => {
  const cases = [
    [0, 'home.evening'],
    [4, 'home.evening'],
    [5, 'home.morning'],
    [11, 'home.morning'],
    [12, 'home.afternoon'],
    [17, 'home.afternoon'],
    [18, 'home.evening'],
    [23, 'home.evening'],
  ];
  for (const [hour, expected] of cases) {
    assert.equal(greetingKey(hour), expected, `hour ${hour}`);
  }
});

test('greetingKey covers every hour with a key that has an English fallback', () => {
  for (let hour = 0; hour < 24; hour += 1) {
    assert.ok(FALLBACK_STRINGS[greetingKey(hour)], `hour ${hour}`);
  }
});

test('isActive: home', () => {
  assert.equal(isActive('home', '/'), true);
  assert.equal(isActive('home', ''), true);
  assert.equal(isActive('home', undefined), true);
  assert.equal(isActive('home', '//'), true);
  assert.equal(isActive('home', '/search'), false);
  assert.equal(isActive('home', '/collection'), false);
});

test('isActive: search', () => {
  assert.equal(isActive('search', '/search'), true);
  assert.equal(isActive('search', '/search/'), true);
  assert.equal(isActive('search', '/search/foo'), true);
  assert.equal(isActive('search', '/'), false);
  assert.equal(isActive('search', '/searchable'), false);
});

test('isActive: library', () => {
  assert.equal(isActive('library', '/collection'), true);
  assert.equal(isActive('library', '/collection/'), true);
  assert.equal(isActive('library', '/collection/albums'), true);
  assert.equal(isActive('library', '/collection/tracks'), false);
  assert.equal(isActive('library', '/collection/tracks/'), false);
  assert.equal(isActive('library', '/collections'), false);
  assert.equal(isActive('library', '/'), false);
});

test('isActive: liked songs', () => {
  assert.equal(isActive('liked', '/collection/tracks'), true);
  assert.equal(isActive('liked', '/collection/tracks/'), true);
  assert.equal(isActive('liked', '/collection'), false);
  assert.equal(isActive('liked', '/collection/albums'), false);
});

test('isActive: items without a route are never active', () => {
  assert.equal(isActive('create', '/'), false);
  assert.equal(isActive('unknown', '/search'), false);
});

const withLocale = (get) => ({ Locale: { get } });

test('t returns the Spotify string when Locale.get has one', () => {
  assert.equal(t('navbar.search', withLocale(() => 'Buscar')), 'Buscar');
});

test('t falls back to English when Locale.get returns the key itself', () => {
  assert.equal(t('navbar.search', withLocale((key) => key)), 'Search');
});

test('t falls back to English when Locale.get returns an empty string', () => {
  assert.equal(t('navbar.search', withLocale(() => '')), 'Search');
});

test('t falls back to English when Locale.get throws', () => {
  const throwing = withLocale(() => { throw new Error('locale not ready'); });
  assert.equal(t('navbar.search', throwing), 'Search');
});

test('t falls back to English without Spicetify or Locale', () => {
  assert.equal(t('home.morning'), 'Good morning');
  assert.equal(t('home.morning', {}), 'Good morning');
});

test('t returns the key when there is no string and no fallback', () => {
  assert.equal(t('no.such.key', withLocale(() => undefined)), 'no.such.key');
});

test('every NAV_ITEMS label has an English fallback', () => {
  const items = NAV_ITEMS.filter((item) => !item.heading);
  assert.ok(items.length > 0);
  for (const item of items) {
    assert.equal(typeof FALLBACK_STRINGS[item.label], 'string', `missing fallback for ${item.label}`);
    assert.ok(FALLBACK_STRINGS[item.label].length > 0, `empty fallback for ${item.label}`);
  }
});

test('NAV_ITEMS ids are unique and every item has a route or an action', () => {
  const items = NAV_ITEMS.filter((item) => !item.heading);
  const ids = items.map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const item of items) {
    assert.ok(item.route || item.action, `${item.id} has neither route nor action`);
  }
});
