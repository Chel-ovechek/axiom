// Экономика: баланс QC, спрос, ранги и начисление дохода.
import { RANKS, STORY_LOGS } from '../data/quests.js';
import { sfx } from '../audio/audio.js';
import { app } from '../core/runtime.js';

export const economy = {
  coins: 150,
  totalEarned: 0,
  coinFrac: 0,
  demand: {},
  recycleBatch: 0,
  recycleShown: 0,
  lastRank: 0
};

export function earn(n) {
  economy.coins += n;
  economy.totalEarned += n;
  const rank = getRank();
  if (rank.idx > economy.lastRank) {
    economy.lastRank = rank.idx;
    app.toast?.(`🎖️ Новый ранг: ${RANKS[rank.idx].name}!`, 'gold');
    sfx.discoveryFanfare();
  }
  STORY_LOGS.forEach((log) => {
    if (economy.totalEarned >= log.reqQC && economy.totalEarned - n < log.reqQC) {
      app.toast?.(`📜 Новая запись бортжурнала: ${log.title}`, 'purple');
    }
  });
  app.updateStats?.();
}

export function getRank() {
  let idx = 0;
  RANKS.forEach((rank, index) => {
    if (economy.totalEarned >= rank.at) idx = index;
  });
  const next = RANKS[idx + 1];
  const pct = next
    ? (economy.totalEarned - RANKS[idx].at) / (next.at - RANKS[idx].at)
    : 1;
  return { idx, pct };
}

export function setLastRank(index) {
  economy.lastRank = index;
}

function showRecycleIndicator(text) {
  const indicator = document.getElementById('recycle-alert');
  if (!indicator) return;
  indicator.innerText = text;
  indicator.classList.remove('hidden');
  clearTimeout(indicator._timer);
  indicator._timer = setTimeout(() => indicator.classList.add('hidden'), 700);
}

export function economyTick() {
  for (const key in economy.demand) {
    economy.demand[key] = Math.min(1, economy.demand[key] + 0.0002);
  }

  if (economy.recycleBatch > 0) {
    economy.recycleShown += economy.recycleBatch;
    economy.recycleBatch = 0;
    if (economy.coinFrac >= 1) {
      const whole = Math.floor(economy.coinFrac);
      economy.coinFrac -= whole;
      earn(whole);
      showRecycleIndicator(`+${whole} QC`);
      sfx.coin();
    }
  }
}
