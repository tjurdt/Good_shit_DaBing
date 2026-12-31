// 流程檢查：模擬幾千天，每個畫面都對一次「這時候可不可能出現這個畫面」。抓拉完還繼續、時間倒退、地點對不上之類的錯。
const bot = require('./bot.js'), D = require('../day.js'), src = require('fs').readFileSync(__dirname + '/../day.js', 'utf8');
let z = 20260202; const rnd = () => { z = Math.imul(z ^ z >>> 15, z | 1) + 0x6d2b79f5 | 0; let t = Math.imul(z ^ z >>> 7, z | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const bad = {}, hit = (k, x) => { (bad[k] ??= [0, x])[0]++; };
const hm = t => (t / 60 | 0) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const N = +process.argv[2] || 3000;
for (let s = 1; s <= N; s++) {
  const c = D.deal(s * 101); c.days = 1 + s % 9; c.debt = s % 5 === 0; c.item = ['', 'paper', 'mint', 'wet', 'sugar'][s % 5]; c.job = D.mission(c);
  const w = new D.World(c), g = D.day(c, w), smart = s % 3; let x = g.next(), t0 = 0, n = 0, over = 0, half = 0, last = '', same = 0, late = 0, diary = 0, oops = 0, sit = 0, cnt = 0;
  const trail = [], sudo = new Set();
  while (!x.done && n++ < 1500) {
    const q = x.value, me = w.me, G = w.g, sc = (w.scene || {}).type, T = q.title + ' ' + (q.text || ''), at = `seed ${s} ${hm(w.t)} [${w.place}|${sc}] ${q.title}  ←  ${trail.slice(-3).join(' ← ')}`;
    trail.push(hm(w.t) + ' ' + q.title);
    if (G.sits !== sit) { sit = G.sits; cnt = 0; } cnt += q.drop || 0;
    if (q.stool && q.stool.p.length !== cnt + (q.stool.half || !G.first ? 0 : G.first.S.p.length)) hit('掉下來的次數跟成果不一樣', at + ' ' + q.stool.p + ' ' + cnt);
    if (w.t < t0 - .01) hit('時間倒退', at); t0 = w.t;
    if (/undefined|NaN|null|剩 -|剩 0 分鐘|還有 -|還有 0 分鐘/.test(T + (q.opts || []).join())) hit('文字壞掉', at);
    const pass = q.k === 'run' && q.tap && [45, 24].includes(q.speed), outside = (c.type % 2 ? w.t >= 490 && w.t < 690 : c.type ? w.t >= 810 && w.t < 990 : false) && !(w.t < G.trip);
    if (over && (q.push || q.doors || q.stool || pass || /要去嗎|出公差|課目：|內務|點名。/.test(q.title))) hit('拉完了還繼續過日子', at);
    if (G.end && !/^(diary|oops)$/.test(sc)) hit('一天結束了還有畫面', at);
    if (q.stool) { if (q.stool.half) half++; else over = 1; } if (half > 1) hit('上半場出現兩次', at);
    if (pass) { if (me.state !== 'none' || w.queue.includes(me)) hit('人還在廁所，時間卻照課表走', at); if (w.lim != null) hit('倒數沒有關掉', at); if (G.stool) hit('已經拉完，還在跑課表', at); }
    if (/^(range|lane|target|dryrun)$/.test(sc) && ![1, 2].includes(c.type)) hit('沒有要打靶卻在靶場', at);
    if (pass && outside && c.type < 3 && sc === 'march') hit('打靶打到一半變成行軍', at);
    if (pass && outside && !/^(march|range|sardine|bush)$/.test(sc)) hit('人在外面，畫面在營區', at);
    if (pass && !outside && /^(march|range)$/.test(sc) && c.type && !/進餐廳|帶隊/.test(w.place)) hit('人在營區，畫面在外面', at);
    if (pass && /^(hall|stall|sink|flush|bowl|paper)$/.test(sc)) hit('上課畫面停在廁所', at);
    if (q.push && me.state !== 'in') hit('沒坐下就在拉', at); if (q.doors && outside) hit('人在外面卻在逛營區廁所', at);
    if (G.pon && !c.rain) hit('沒下雨穿小飛俠', at); if (w.t > 1275 && sc !== 'diary') { if (!late++) hit('熄燈後還在活動', at); }
    if (/^寫大兵日記/.test(q.title) && ++diary > 1) hit('日記寫兩次', at);
    if (q.k === 'ask' && !q.doors && !q.board && !q.zones) { same = q.title === last ? same + 1 : 0; if (same > 2 && !/要去嗎|肚子還沒動靜|一片安靜|白的|還有一點|還很多|不通|國軍|候診|看完醫生|一片金星/.test(q.title)) hit('同一題連問四次', at); last = q.title; }
    if (!(me.urge <= me.limit && me.limit <= me.fade)) hit('屎意還沒來就過期', at); if (/^來不及了/.test(q.title)) oops = 1;
    if (q.k === 'ask' && !q.opts.length) hit('沒有選項', at);
    if (sc === 'paper' && /寫到一半的數獨/.test((q.opts || []).join())) sudo.add(/口袋/.test(q.opts.join()) ? 'p' : 'n'); if (sudo.size > 1) hit('同一天有兩種數獨', at);
    if (pass && sc === 'meal' && w.t < 700 && !G.trip && G.fed == null) hit('還沒進門就在吃飯', at);
    if (q.k === 'run' && !(q.to > w.t)) hit('時間長度是零或負的', at); const B = bot(q, w, D, rnd, smart); if (B) { x = g.next(B.v); continue; }
    if (q.k === 'run') { if (!(q.to > w.t)) hit('時間長度是零或負的', at); while (w.t < q.to && !(q.until && q.until())) { if (q.push) w.me.loud = s % 7 === 0; w.step(); } x = g.next(q.btns && q.btns.length && rnd() < .05 ? rnd() * q.btns.length | 0 : undefined); }
    else { let a = rnd() * q.opts.length | 0; if (smart) { const f = q.opts.findIndex(o => /衝了|就這間|第一張|再擦/.test(o[0])); if (f >= 0) a = f; } x = g.next(q.board ? 0 : smart && sc === 'map' && q.zones && w.t >= me.urge ? 200 : (q.zones || q.dial) && rnd() < .9 ? 200 + (rnd() * (q.rub ? 8 : q.dial ? 31 : 5) | 0) : a); }
  }
  const G = w.g; if (!x.done) hit('停不下來', 'seed ' + s); else { if (!diary) hit('沒寫日記', 'seed ' + s); if (!/^(done|pants|gone|none)$/.test(G.end)) hit('結局不明 ' + G.end, 'seed ' + s);
    if (G.end === 'pants' && !oops) hit('拉在褲子上卻沒有畫面', 'seed ' + s);
    if (G.end === 'done') { if (!G.stool) hit('結局是拉完，卻沒有成果', 'seed ' + s); else { try { c.job[1](G); } catch (e) { hit('附帶任務出錯', 'seed ' + s + e); } } if (x.value.parts.some(p => !(p[1] >= 0 && p[1] <= p[2]))) hit('分數超出範圍', 'seed ' + s); } else if (over) hit('拉完了，結局卻說沒拉', 'seed ' + s);
    G.log.forEach((l, i) => { if (i && l[0] < G.log[i - 1][0] - .01) hit('紀錄時間倒退', 'seed ' + s + ' ' + l[1]); }); }
}
// 會結束一天的函式，回傳值不能丟掉
src.split('\n').forEach((l, i) => { for (const m of l.matchAll(/(^|[;{}] *|\) )yield\* (toilet|sit|trySit|event|hospital|punish|quake1|survey|enema|finishDuty|movie|medic|lost|pass|evening|bath|f\[1\])\(/g)) if (!(m[2] === 'evening')) hit('結果被丟掉', 'day.js:' + (i + 1) + ' ' + l.slice(m.index, m.index + 60)); });
for (const k in bad) console.log(k, bad[k][0], '\n   ', bad[k][1]);
console.log('flow', N, 'bad', Object.keys(bad).length); if (Object.keys(bad).length) process.exit(1);
