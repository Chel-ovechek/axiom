// Единое состояние журнала реакций, чертежей и достижений.
const STORAGE_KEY = 'chimera_content_v1';

export const CS = { rx: {}, hint: {}, bp: {}, bph: {}, ach: {} };

try {
  Object.assign(CS, JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'));
} catch {
  // Повреждённое или недоступное сохранение контента не блокирует запуск игры.
}

export function persistContentState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(CS));
  } catch {
    // Хранилище может быть недоступно; игровой процесс продолжается.
  }
}
