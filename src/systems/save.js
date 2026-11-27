// save.js - сохранение и загрузка прогресса в localStorage (вынесено из main.js)
const SAVE_KEY = 'chimera_save_v2';
let gstat = { events: {} }, pendingSys = null;

function saveGame() {
  try {
    let bin = '';
    for (let i = 0; i < physics.grid.length; i += 8192) bin += String.fromCharCode.apply(null, physics.grid.subarray(i, i + 8192));
    const quests = {};
    QUESTS_DATA.forEach(q => quests[q.id] = [q.done ? 1 : 0, q.current || 0]);
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      coins, totalEarned, quests, sound: sfx.enabled, gstat, sys: typeof systemsSave === 'function' ? systemsSave() : null, grid: btoa(bin),
      unlocked: Object.values(ELEMENTS).filter(e => e.unlocked).map(e => e.id)
    }));
  } catch (e) { /* хранилище недоступно, не критично */ }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    gstat = s.gstat || gstat; pendingSys = s.sys || null;
    coins = s.coins ?? coins; totalEarned = s.totalEarned ?? 0;
    sfx.enabled = s.sound !== false;
    (s.unlocked || []).forEach(id => { if (ELEMENTS[id]) ELEMENTS[id].unlocked = true; });
    QUESTS_DATA.forEach(q => { const v = s.quests?.[q.id]; if (v) { q.done = !!v[0]; q.current = v[1]; } });
    if (s.grid) {
      const bin = atob(s.grid);
      if (bin.length === W * H) { for (let i = 0; i < bin.length; i++) physics.grid[i] = bin.charCodeAt(i); physics.buildBorders(); }
    }
  } catch (e) { /* битое сохранение игнорируем */ }
}

function resetProgress() {
  if (!confirm('Стереть весь прогресс и начать с нуля?')) return;
  localStorage.removeItem(SAVE_KEY);
  location.reload();
}

window.addEventListener('beforeunload', saveGame);
setInterval(saveGame, 10000);
