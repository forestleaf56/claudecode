/* ==========================================================================
   I18N: English source strings are the keys; other languages map them.
   Untranslated strings fall back to English, so nothing can go missing.
   t('Aura: {0}', 'PIXEL') fills numbered placeholders.
   ========================================================================== */
PF.i18n = (() => {
  const dicts = { en: {} };
  let lang = 'en', vals = null;
  const made = new Set(); // outputs of templated translations, so re-translating them is a no-op
  const fill = (s, args) => s.replace(/\{(\d)\}/g, (_, i) => (args[i] !== undefined ? args[i] : ''));
  const api = {
    get lang() { return lang; },
    add(code, map) { dicts[code] = Object.assign(dicts[code] || {}, map); vals = null; },
    // true when s is a source string or an already-translated one for the current language
    known(s) { const d = dicts[lang] || {}; if (!vals) vals = new Set(Object.values(d)); return s in d || vals.has(s) || made.has(s); },
    t(s, ...args) {
      if (s == null) return '';
      const d = dicts[lang];
      const out = (d && d[s]) || s;
      if (!args.length) return out;
      const r = fill(out, args);
      if (made.size > 400) made.clear();
      made.add(r);
      return r;
    },
    // re-apply the saved language and translate static markup tagged with data-i18n
    apply() {
      lang = (PF.Save && PF.Save.data.settings.lang) || 'en'; vals = null;
      if (!dicts[lang]) lang = 'en';
      document.documentElement.lang = lang;
      document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = api.t(el.dataset.i18n); });
    },
  };
  return api;
})();
const t = (...a) => PF.i18n.t(...a);
