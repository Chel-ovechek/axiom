// Настройки интерфейса и визуального восприятия.
const STORAGE_KEY = 'axioma_preferences_v1';

export const preferences = {
  softTextures: true,
  softPhysics: true,
  reducedMotion: false,
  glow: 0.35
};

export function loadPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (typeof saved.softTextures === 'boolean') preferences.softTextures = saved.softTextures;
    if (typeof saved.softPhysics === 'boolean') preferences.softPhysics = saved.softPhysics;
    if (typeof saved.reducedMotion === 'boolean') preferences.reducedMotion = saved.reducedMotion;
    if (Number.isFinite(saved.glow)) preferences.glow = Math.max(0, Math.min(0.7, saved.glow));
  } catch {
    // При недоступном или повреждённом хранилище используются настройки по умолчанию.
  }
  return preferences;
}

export function updatePreference(name, value) {
  if (!Object.prototype.hasOwnProperty.call(preferences, name)) return;
  if (name === 'glow') value = Math.max(0, Math.min(0.7, Number(value) || 0));
  else value = Boolean(value);
  preferences[name] = value;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Настройка остаётся активной до перезагрузки, даже если storage недоступен.
  }
  return preferences[name];
}
