const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const script = fs.readFileSync(path.join(__dirname, '../_includes/theme.js'), 'utf8');

function load({ saved = null, dark = false, blocked = false } = {}) {
  const system = Object.assign(new EventTarget(), { matches: dark });
  const window = Object.assign(new EventTarget(), { matchMedia: () => system });
  const select = new EventTarget();
  const dataset = {};
  const document = Object.assign(new EventTarget(), { documentElement: { dataset } });
  const localStorage = {
    getItem() {
      if (blocked) throw new Error('Storage disabled');
      return saved;
    },
    setItem(key, value) {
      if (blocked) throw new Error('Storage disabled');
      saved = value;
    }
  };
  vm.runInNewContext(script, { window, document, localStorage });
  const initial = dataset.theme;
  document.getElementById = id => id === 'theme' ? select : null;
  document.dispatchEvent(new Event('DOMContentLoaded'));
  return {
    initial, dataset, select,
    saved: () => saved,
    choose(value) {
      select.value = value;
      select.dispatchEvent(new Event('change'));
    },
    setDark(matches) {
      system.matches = matches;
      system.dispatchEvent(new Event('change'));
    },
    restore(value) {
      saved = value;
      window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
    }
  };
}

test('System follows the OS before the header loads and on subsequent changes', () => {
  for (const saved of [null, 'system', 'invalid']) {
    const page = load({ saved, dark: true });
    assert.equal(page.initial, 'dark');
    assert.equal(page.select.value, 'system');
    page.setDark(false);
    assert.equal(page.dataset.theme, 'light');
    page.setDark(true);
    assert.equal(page.dataset.theme, 'dark');
    assert.equal(page.saved(), saved);
  }
});

test('explicit themes persist across loads and override OS changes until System is selected', () => {
  for (const theme of ['light', 'dark']) {
    const page = load();
    page.choose(theme);
    assert.equal(page.dataset.theme, theme);
    assert.equal(page.saved(), theme);
    const next = load({ saved: page.saved(), dark: theme === 'light' });
    assert.equal(next.initial, theme);
    assert.equal(next.select.value, theme);
    next.setDark(true);
    next.setDark(false);
    assert.equal(next.dataset.theme, theme);
    next.choose('system');
    assert.equal(next.saved(), 'system');
    assert.equal(next.dataset.theme, 'light');
    next.setDark(true);
    assert.equal(next.dataset.theme, 'dark');
  }
});

test('returning to a cached page restores the latest choice and dropdown', () => {
  const page = load({ saved: 'light' });
  page.restore('dark');
  assert.equal(page.dataset.theme, 'dark');
  assert.equal(page.select.value, 'dark');
});

test('blocked storage allows switching themes for the current page', () => {
  const page = load({ blocked: true, dark: true });
  assert.equal(page.initial, 'dark');
  page.choose('light');
  assert.equal(page.dataset.theme, 'light');
  assert.equal(page.saved(), null);
});
