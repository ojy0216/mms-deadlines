(function () {
  'use strict';
  const key = 'mms-deadlines-theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let preference = 'system';

  function readPreference() {
    try {
      const saved = localStorage.getItem(key);
      preference = saved === 'light' || saved === 'dark' ? saved : 'system';
    } catch {
      // Keep the in-memory preference when storage is unavailable.
    }
  }

  function applyTheme() {
    const systemTheme = system.matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = preference === 'system' ? systemTheme : preference;
  }

  // Run synchronously before the stylesheet, while the header is still unparsed.
  readPreference();
  applyTheme();
  system.addEventListener('change', applyTheme);

  document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('theme');
    select.value = preference;
    select.addEventListener('change', () => {
      preference = select.value;
      applyTheme();
      try {
        localStorage.setItem(key, preference);
      } catch {
        // The selection still works for this page.
      }
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) {
        readPreference();
        applyTheme();
        select.value = preference;
      }
    });
  });
}());
