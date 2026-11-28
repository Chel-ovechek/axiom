// Визуальные настройки игры. Хранятся отдельно от игрового сохранения.
const STORAGE_KEY = 'axioma_preferences_v2';
const LEGACY_STORAGE_KEY = 'axioma_preferences_v1';

export const preferences = {
  // 75% оставляет небольшие чёткие промежутки между соседними пикселями.
  particleSize: 75,
  mutedPalette: false,
  reducedMotion: false,
  glow: 18
};

export function loadPreferences() {
  try {
    const savedText = localStorage.getItem(STORAGE_KEY);
    if (savedText) {
      const saved = JSON.parse(savedText);
      if (Number.isFinite(saved.particleSize)) preferences.particleSize = normalizeParticleSize(saved.particleSize);
      if (typeof saved.mutedPalette === 'boolean') preferences.mutedPalette = saved.mutedPalette;
      if (typeof saved.reducedMotion === 'boolean') preferences.reducedMotion = saved.reducedMotion;
      if (Number.isFinite(saved.glow)) preferences.glow = clamp(saved.glow, 0, 100);
    } else {
      // Сохраняем настройку доступности, но не переносим прежнее размытие/снижение
      // насыщенности: в старой версии они давали нежелательный эффект «мыла».
      const legacy = JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY) || '{}');
      if (typeof legacy.reducedMotion === 'boolean') preferences.reducedMotion = legacy.reducedMotion;
    }
  } catch {
    // При недоступном или повреждённом хранилище используются настройки по умолчанию.
  }
  return preferences;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, Math.round(Number(value))));
}

function normalizeParticleSize(value) {
  const size = clamp(value, 50, 100);
  return size < 63 ? 50 : size < 88 ? 75 : 100;
}

export function updatePreference(name, value) {
  if (!Object.prototype.hasOwnProperty.call(preferences, name)) return;
  if (name === 'particleSize') value = normalizeParticleSize(value);
  else if (name === 'glow') value = clamp(value, 0, 100);
  else value = Boolean(value);
  preferences[name] = value;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Настройка остаётся активной до перезагрузки, даже если storage недоступен.
  }
  return preferences[name];
}
