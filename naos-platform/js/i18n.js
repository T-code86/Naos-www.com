import { SITE_CONFIG } from './site-config.js';

const STORAGE_KEY = 'naos_locale';
let currentDict = {};

export function getActiveLocale() {
  const saved = localStorage.getItem(STORAGE_KEY);
  const valid = SITE_CONFIG.supportedLocales.some((l) => l.code === saved);
  return valid ? saved : SITE_CONFIG.defaultLocale;
}

export function getBasePrefix() {
  return window.location.pathname.includes('/admin/') ? '../' : '';
}

export async function setLocale(localeCode) {
  const meta = SITE_CONFIG.supportedLocales.find((l) => l.code === localeCode) || SITE_CONFIG.supportedLocales[0];
  localStorage.setItem(STORAGE_KEY, meta.code);
  document.documentElement.lang = meta.code;
  document.documentElement.dir = meta.dir;

  try {
    const res = await fetch(`${getBasePrefix()}locales/${meta.code}.json`);
    currentDict = res.ok ? await res.json() : {};
  } catch {
    currentDict = {};
  }
  applyTranslations();
}

export function t(key, fallback = '') {
  return currentDict[key] || fallback || key;
}

export function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key && currentDict[key]) el.textContent = currentDict[key];
  });
}
