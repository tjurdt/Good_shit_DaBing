// 測試用的玩家：會連點、打拍子、打蟲。good 是認不認真。不屬於這些玩法就回傳 null，由各測試自己處理
module.exports = (q, w, D, rnd, good) => {
  if (q.k !== 'run' || !(q.mash || q.beat || q.zones)) return null;
  const step = () => w.t < q.to && w.step();
  if (q.mash) { if (rnd() < (good ? .97 : .7)) return { v: 0 }; step(); return w.t < q.to ? { v: 0 } : {}; }
  if (q.zones) { if (good && rnd() < .8) return { v: 200 }; while (w.t < q.to) step(); return {}; }
  while (w.t < q.to) { const i = Math.round((w.t - q.beat.t) / D.DT); if (i >= -1 && (i + 1) % 4 === 0) { const k = (i + 1) / 4; if (k < q.beat.s.length && !q.beat.hit[k] && rnd() < (good ? .95 : .3)) return { v: good ? k % 2 : rnd() * 2 | 0 }; } step(); }
  return {};
};
