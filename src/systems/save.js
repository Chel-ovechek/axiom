// Сохранение и загрузка игрового прогресса.
import { TYPE, ELEMENTS } from '../data/elements.js';
import { QUESTS_DATA } from '../data/quests.js';
import { economy } from './economy.js';
import { sfx } from '../audio/audio.js';
import { app } from '../core/runtime.js';

const SAVE_KEY = 'chimera_save_v2';

export const saveState = {
  gstat: { events: {} },
  pendingSys: null
};

export function saveGame() {
  try {
    let bin = '';
    for (let i = 0; i < app.physics.grid.length; i += 8192) {
      bin += String.fromCharCode.apply(null, app.physics.grid.subarray(i, i + 8192));
    }
    const quests = {};
    QUESTS_DATA.forEach((quest) => {
      quests[quest.id] = [quest.done ? 1 : 0, quest.current || 0];
    });
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      coins: economy.coins,
      totalEarned: economy.totalEarned,
      quests,
      sound: sfx.enabled,
      gstat: saveState.gstat,
      sys: app.systemsSave?.() ?? null,
      grid: btoa(bin),
      unlocked: Object.values(ELEMENTS).filter((element) => element.unlocked).map((element) => element.id)
    }));
  } catch {
    // Недоступность хранилища не должна останавливать игру.
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);

    saveState.gstat = saved.gstat || saveState.gstat;
    saveState.pendingSys = saved.sys || null;
    economy.coins = saved.coins ?? economy.coins;
    economy.totalEarned = saved.totalEarned ?? 0;
    sfx.enabled = saved.sound !== false;

    (saved.unlocked || []).forEach((id) => {
      if (ELEMENTS[id]) ELEMENTS[id].unlocked = true;
    });
    QUESTS_DATA.forEach((quest) => {
      const value = saved.quests?.[quest.id];
      if (value) {
        quest.done = !!value[0];
        quest.current = value[1];
      }
    });

    if (saved.grid) {
      const bin = atob(saved.grid);
      if (bin.length === app.W * app.H) {
        for (let i = 0; i < bin.length; i++) {
          app.physics.grid[i] = bin.charCodeAt(i);
        }
        app.physics.buildBorders();
      }
    }
  } catch {
    // Повреждённое сохранение игнорируется.
  }
}

export function resetProgress() {
  if (!confirm('Стереть весь прогресс и начать с нуля?')) return;
  localStorage.removeItem(SAVE_KEY);
  location.reload();
}

window.addEventListener('beforeunload', saveGame);
setInterval(saveGame, 10000);
