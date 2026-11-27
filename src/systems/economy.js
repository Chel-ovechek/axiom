// economy.js - монеты QC, спрос на вещества, ранги, уведомления о доходе (вынесено из main.js)
let coins = 150, totalEarned = 0, coinFrac = 0;
const demand = {};   // спрос на вещества: падает при продаже, восстанавливается со временем
let recycleBatch = 0, recycleShown = 0;

function earn(n) {
  coins += n; totalEarned += n;
  const r = getRank();
  if (r.idx > lastRank) { lastRank = r.idx; toast(`🎖️ Новый ранг: ${RANKS[r.idx].name}!`, 'gold'); sfx.discoveryFanfare(); }
  STORY_LOGS.forEach(l => { if (totalEarned >= l.reqQC && totalEarned - n < l.reqQC) toast(`📜 Новая запись бортжурнала: ${l.title}`, 'purple'); });
  updateStats();
}

function getRank() {
  let idx = 0;
  RANKS.forEach((r, i) => { if (totalEarned >= r.at) idx = i; });
  const next = RANKS[idx + 1];
  const pct = next ? (totalEarned - RANKS[idx].at) / (next.at - RANKS[idx].at) : 1;
  return { idx, pct };
}

function showRecycleIndicator(txt) {
  const ind = document.getElementById('recycle-alert');
  if (!ind) return;
  ind.innerText = txt;
  ind.classList.remove('hidden');
  clearTimeout(ind._timer);
  ind._timer = setTimeout(() => ind.classList.add('hidden'), 700);
}

// Ежекадровое обновление экономики: восстановление спроса и зачисление дробных QC
function economyTick() {
  for (const k in demand) demand[k] = Math.min(1, demand[k] + 0.0002);

  if (recycleBatch > 0) {
    recycleShown += recycleBatch; recycleBatch = 0;
    if (coinFrac >= 1) {
      const whole = Math.floor(coinFrac); coinFrac -= whole;
      earn(whole); showRecycleIndicator(`+${whole} QC`); sfx.coin();
    }
  }
}
