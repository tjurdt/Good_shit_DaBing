// 「步兵連大便強」引擎。畫面和規則分開：day() 是產生器，每次 yield 一個「請求」給畫面（或測試機器人）處理。
//   {k:'run', to, speed, until, btns}  時間往前走；按了按鈕就回傳按鈕編號
//     push：正在拉，玩家可以按住用力（直接改 me.loud）；pop、sfx：畫面上的狀聲字和音效
//     still：玩家碰到螢幕就等於按 0（升旗立正）；clench：要一直按住，放開就等於按 0（夾緊）
//   {k:'ask', title, text, opts, doors, alert} 停下來讓玩家選；alert 是紅色通報；回傳選項編號，點門回傳 100+門號
// 9×9 五子棋。格子：0 空、1 玩家、2 鄰兵
const Five = (() => {
  const D = [[1, 0], [0, 1], [1, 1], [1, -1]], at = (A, x, y) => x < 0 || y < 0 || x > 8 || y > 8 ? -1 : A[y * 9 + x];
  // 從 i 往 (dx,dy) 兩邊數同色的有幾顆，以及兩端有幾邊還空著
  const line = (A, i, who, [dx, dy]) => { let n = 1, open = 0; for (const s of [1, -1]) { let x = i % 9 + dx * s, y = (i / 9 | 0) + dy * s; while (at(A, x, y) === who) { n++; x += dx * s; y += dy * s; } if (at(A, x, y) === 0) open++; } return [n, open]; };
  const win = (A, i) => D.some(d => line(A, i, A[i], d)[0] >= 5);
  const worth = (A, i, who) => D.reduce((s, d) => { const [n, o] = line(A, i, who, d); return s + (n >= 5 ? 1e5 : o ? [0, 1, 8, 60, 900][n] * o * o : 0); }, 0);
  const move = (A, who, r) => { let best = -1, top = -1; A.forEach((c, i) => { if (c) return; const v = (worth(A, i, who) * 1.2 + worth(A, i, 3 - who) + 4 - Math.abs(i % 9 - 4) / 2 - Math.abs((i / 9 | 0) - 4) / 2) * (.6 + r() * .8); if (v > top) { top = v; best = i; } }); return best; };
  return { win, move };
})();
const Day = (() => {
  const DT = 0.25, H = (h, m) => h * 60 + m, CLOSE = 1260;
  const WIN = [['起床前', 330, 380, 1], ['早餐後下課', H(7, 30), H(7, 50)], ['上午第一節下課', H(8, 50), H(9, 0)], ['上午第二節下課', H(9, 50), H(10, 10)],
    ['午餐後', H(12, 10), H(12, 30)], ['午休', H(12, 30), H(13, 20), 1], ['下午第一節下課', H(14, 10), H(14, 20)], ['下午第二節下課', H(15, 10), H(15, 30)],
    ['下午第三節下課', H(16, 20), H(16, 30)], ['晚餐後', H(18, 20), H(18, 40)], ['手機時間', H(19, 30), CLOSE, 1]]
    .map(([name, start, end, off], k) => ({ k, name, start, end, off: !!off, hard: k === 4 ? H(13, 20) : end }));
  // 一天的課表：[開始, 名稱, 場景]。下課時段在 WIN，這裡是下課以外的每一格
  const SCHED = [[330, '起床前', 'dark2'], [360, '起床、整內務、盥洗', 'barrack'], [380, '集合、早點名', 'tent'], [400, '打掃環境', 'clean'], [415, '帶隊唱歌進餐廳', 'march'], [420, '早餐', 'meal'], [440, '回寢室整裝', 'barrack'],
    [450, '早餐後下課', 'yard'], [470, '軍械室取槍', 'armory'], [490, '上午第一堂操課', 'class'], [530, '下課', 'yard'], [540, '上午第二堂操課', 'class'], [590, '下課', 'yard'], [610, '上午第三堂操課', 'class'], [690, '帶回、午餐', 'meal'],
    [730, '午餐後下課', 'yard'], [750, '午休', 'barrack'], [800, '起床集合', 'tent'], [810, '下午第一堂操課', 'class'], [850, '下課', 'yard'], [860, '下午第二堂操課', 'class'], [910, '下課', 'yard'], [930, '下午第三堂操課', 'class'], [980, '下課', 'yard'],
    [990, '體能訓練', 'pt'], [1030, '擦槍、還槍', 'armory'], [1050, '晚餐', 'meal'], [1100, '晚餐後下課', 'yard'], [1120, '回中山室集合', 'movie'], [1140, '晚間課程', 'movie'], [1170, '盥洗、手機時間', 'barrack'], [1260, '晚點名、就寢', 'tent']];
  const seg = t => { let i = SCHED.length - 1; while (i && SCHED[i][0] > t) i--; return i; };
  const P = { people: 199, stalls: 15, off: 85, morning: 5, clog: 4, gone: 50 };
  const rng = a => { a = (a * 2654435761) >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  // 洗牌一律用這個。sort(() => r() - .5) 在不同瀏覽器呼叫亂數的次數不同，每日一屎會變成不同天
  const shuf = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const say = n => String(n).padStart(3, '0').replace(/\d/g, d => '洞么兩三四五六拐八鉤'[d]); // 軍中數字念法

  const KIND = [['閃電型', '拉得快，憋不久', 5, 7, 75, 115], ['標準型', '拉屎時間普通', 7, 10, 110, 180], ['慢工型', '要拉很久', 11, 13, 130, 210], ['敏感型', '來得很急', 6, 9, 65, 105]];
  const TOUGH = .37; // 難度：能憋的時間打幾折。調小就更難，改完用 balance 看 smart 的成功率（目標七成多）
  // 便意什麼時候來：四分之三在白天，四分之一晚餐前後才來（才會遇到洗澡和手機時間）
  const late = z => z < .74 ? 358 + z / .74 * 472 : 940 + (z - .74) / .26 * 200;
  function deal(seed) {
    const r = rng(seed ^ 0x5bd1e995), U = (a, b) => a + r() * (b - a), k = KIND[r() * 4 | 0], base = Math.round(U(k[2], k[3]));
    const x = r(), rain = r() < .28, out = rain ? .14 : .44, type = x >= out ? 0 : 1 + (x / out * 4 | 0); // 下雨天多半不打靶、不行軍
    return { seed, co: r() < .5 ? '二' : '三', no: 1 + (r() * 100 | 0), pref: r() < .6 ? 'sit' : 'squat', rain, wake: r() < .2, guest: r() < .38, gunEarly: r() < .5, septic: r() < .12, kind: k[0], note: k[1], base, dur: Math.max(4, base + U(-1.2, 1.2)), urge: Math.round(late(r())), hold: Math.round(U(k[4], k[5]) * TOUGH / 5) * 5, lag: U(20, 60),
      paper: 3 + (r() * 4 | 0), days: 2 + (r() * 3 | 0), type, gunLate: r() < .5, plan: ['整天在營區操課', '上午打靶', '下午打靶', '上午行軍', '下午行軍'][type], gun: type > 0 || r() < .4, smoke: r() < .3 };
  }

  class World {
    constructor(c) {
      const r = rng(c.seed), U = (a, b) => a + r() * (b - a), N = (m, s) => m + s * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r());
      this.t = 330; this.queue = []; this.k = -1; this.r = rng(c.seed ^ 0x2f0a11);
      this.st = Array.from({ length: P.stalls }, () => { const x = r(); return { free: 0, dead: false, shut: 0, m: null, a: 0, dirt: x < .5 ? 0 : x < .72 ? 1 : x < .84 ? 2 : x < .91 ? 3 : x < .95 ? 4 : x < .98 ? 5 : 6 }; });
      shuf([...this.st.keys()], r).forEach((i, n) => this.st[i].squat = n > 5); // 15 間裡 6 間坐式、9 間蹲式
      this.st.forEach((x, i) => { if (r() < (c.septic ? .45 : .22)) { x.dead = true; x.dirt = 6; } }); if (this.st.filter(x => !x.dead).length < 5) this.st.slice(0, 5).forEach(x => { x.dead = false; x.dirt = Math.min(x.dirt, 2); });
      this.men = Array.from({ length: P.people + (c.guest ? 40 : 0) }, (_, i) => {
        const x = r() * 100, rest = 100 - P.morning; let urge;
        if (x < P.morning) urge = N(410, 40); else if (x < P.morning + rest * .6) urge = [440, 725, 1090][r() * 3 | 0] + U(0, 50);
        else if (x < P.morning + rest * .85) urge = U(400, 1140); else urge = N(1150, 35);
        urge = Math.min(1200, Math.max(330, urge)); const base = U(7, 18), hold = U(90, 330), y = r();
        return { id: i + 1, base, dur: Math.min(15, Math.max(5, base + N(0, 1))), urge, hold, lead: U(0, 90), buf: U(.5, 3), maxQ: 1 + (r() * 6 | 0), maxD: r() < .7 ? 2 : 3,
          fade: r() * 100 < P.gone ? urge + hold + U(0, 60) : Infinity, clog: r() * 100 < P.clog, mess: y < .006 ? 6 : y < .016 ? 5 : y < .034 ? 4 : y < .06 ? 3 : y < (c.rain ? .22 : .13) ? 1 : 0, arr: WIN.map(() => r()), roll: WIN.map(() => r() * 100), state: 'none' };
      });
      this.me = { me: true, maxD: 2, state: 'none', prog: 0, dur: c.dur, base: c.base, urge: c.urge, hold: c.hold, limit: c.urge + c.hold, fade: c.urge + c.hold + c.lag };
    }
    usable(s) { return !s.dead && s.shut <= this.t; }
    wave(t) { const m = this.me; return !!m.wp && ((t - m.w0) % m.wp + m.wp) % m.wp < 1.25; } // 腸子在幫忙的時候。這時用力才划算
    step() {
      const t = this.t += DT, me = this.me;
      for (const m of this.men) if (m.state === 'none' && m.fade <= t) m.state = 'gone';
      for (const s of this.st) if (s.m && !s.m.me && s.free <= t) { if (s.m.clog) { s.dead = true; s.dirt = 6; } else s.dirt = s.m.mess > 1 ? Math.max(s.dirt, s.m.mess) : Math.min(3, Math.max(s.dirt, s.dirt < 3 ? s.dirt + s.m.mess : 0)); s.m = null; }
      const wave = me.state === 'in' && this.wave(t - DT / 2); if (me.state === 'in' && !me.pause) { me.prog += DT * (me.pm || 1) * (me.loud ? wave ? 2.8 : 1.2 : 1); if (me.loud) wave ? me.hit++ : me.miss++; }
      if (me.state === 'in') { me.strain = Math.max(0, (me.strain || 0) + DT * (me.loud ? wave ? .24 : .8 : -.5)); if (me.loud) me.pushed = (me.pushed || 0) + DT; }
      if (t === H(18, 50)) for (const s of this.st) if (!s.dead) s.dirt = 0; // 晚上打掃
      const b = WIN.find(b => t >= b.start && t < b.end);
      if ((b ? b.k : -1) !== this.k) {
        this.queue = this.queue.filter(m => m.me || (m.state = 'none', false)); this.k = b ? b.k : -1;
        if (b) for (const m of this.men) { m.seen = false; m.at = b.start + (b.k ? 0 : 30) + m.arr[b.k] * (b.k === 10 ? 60 : !b.k ? 15 : b.off ? 25 : 2);
          m.fr = m.roll[b.k] < P.off || !WIN.some(w => w.k > b.k && !w.off && w.start <= m.urge + m.hold && m.base + m.buf + 1 <= w.end - w.start); }
      }
      if (b) {
        const good = this.st.filter(s => this.usable(s) && s.dirt < 3), ok = good.length, nf = good.filter(s => !s.m).length, eve = b.k === 10;
        const est = a => a < nf ? 0 : ok ? (a - nf + 1) * 10 / ok : 999, fits = (m, a) => t + est(a) + m.base + m.buf + 1 <= (m.fr ? b.hard : b.end), join = [];
        for (const m of this.men) {
          if (m.state !== 'none' || m.seen || m.at > t) continue; m.seen = true; const a = this.queue.length + join.length;
          if (!eve) { if (b.off && !m.fr) continue; if (m.urge > t && (m.urge - m.lead > t || a >= nf)) continue; }
          if ((eve || a - nf < m.maxQ) && fits(m, a)) join.push(m); else if (eve && ok) { m.seen = false; m.at = t + 2; }
        }
        join.sort((x, y) => x.at - y.at).forEach(m => { m.state = 'queue'; this.queue.push(m); });
        this.queue = this.queue.filter((m, i) => m.me || fits(m, i) || (m.state = 'none', false));
      }
      for (let i = 0; i < this.queue.length; i++) { const m = this.queue[i], lim = !m.me && t > m.urge + m.hold ? 5 : m.maxD;
        const j = this.st.findIndex(s => this.usable(s) && !s.m && s.dirt <= lim); if (j < 0) continue;
        this.queue.splice(i--, 1); if (m.me) { this.sit(j); continue; }
        const s = this.st[j]; s.m = m; s.a = t; m.state = 'done'; s.free = Math.min(t + m.dur, (b ? b.hard : t + 5) - 1); }
    }
    sit(j) { const s = this.st[j]; s.m = this.me; s.a = this.t; s.free = Infinity; this.me.state = 'in'; this.me.stall = j; }
    out() { const s = this.st[this.me.stall]; s.m = null; s.free = this.t; this.me.state = 'none'; }
  }

  // ───── 台詞 ─────
  const pick = (r, a) => a[r() * a.length | 0];
  const LATE = ['「全連在這裡曬太陽，就為了等你一條屎！」', '「你再晚一點，我們就直接幫你辦退伍了！」', '「現在幾點？手錶戴好看的是不是！全連等你一個人，你好大的官威啊！」', '「你是去上廁所還是去蓋廁所？前置量呢？我每天講的前置量呢！」', '「全連都到齊了，就缺你一個！你的屎比部隊重要是不是！」', '「掉進去了是不是？要不要我派一個班去撈你！」', '「這麼會拉，等一下伏地挺身預備，我看你還拉不拉得出來！」'];
  const NO = ['「膀胱跟大腸都不受控是不是？那你還能控制什麼？」', '「你上一節下課在幹嘛？跟鄰兵聊天嘛！我都有看到！」', '「剛才下課你在幹嘛？現在才想到？手放下！」', '「上課上課，下課下課！你當這裡自己家喔？」', '「報告什麼報告！忍一下會死是不是！」', '「一個要去，等一下整排都要去。坐好！」', '「你媽叫你起床的時候你怎麼不去？給我憋著！」'];
  const YES = ['「……臉都白了。給你八分鐘，跑步去！」', '「快去！八分鐘沒回來我進去撈你。」', '「下次下課就給我解決。去！」'];
  const KNOCK = ['「裡面的好了沒啦！」', '「欸，你是在裡面生小孩喔！」', '「外面排一排人欸，節省一點好不好！」', '「再不出來我要尿在你門口了！」'];
  const DIRT = [['很乾淨', ''], ['有點水漬', ''], ['邊緣有尿漬', ''], ['前一位沒沖', '還在裡面。'],
    ['小炸屎', '邊緣噴了一圈。'], ['中度炸屎', '裡面外面都有。'], ['炸屎現場', '牆壁、門板、天花板都有。']];
  const PEN = [0, 1, 4, 8, 11, 16, 22];
  const ITEM = [['雞塊配可樂', .4, 45], ['熱狗捲', .3, 45], ['大杯冰奶茶', .45, 25], ['炸雞排配大冰奶', .5, 60], ['滷味加辣', .45, 50], ['涼麵和冬瓜茶', .3, 40], ['鹹酥雞', .4, 50]];
  // 菜色：[多少公克, 提示, 拉肚子機率, 顏色]
  const Q = '比較好拉', K = '更快有感覺', Y = '比較硬', Z = '可能拉肚子', FOOD = { 饅頭: [30, ''], 荷包蛋: [15, Y], 豆漿: [10, K], 炒麵: [35, ''], 稀飯: [20, Q], 麵筋: [15, ''], 滷蛋: [15, Y], 地瓜: [35, Q], 吐司: [20, ''], 熱狗: [20, ''], 奶茶: [10, Z, .18], 水煮蛋: [15, Y], 飯糰: [35, ''], 米漿: [15, K], 小籠包: [25, ''], 茶葉蛋: [15, Y], 蘿蔔糕: [25, ''], 玉米濃湯: [20, K], 火腿: [15, ''],
    帶毛豬腳: [35, ''], 防彈豬排: [45, Y], 高麗菜: [25, Q], 香蕉: [20, Q], 炸雞腿: [40, Y], 空心菜: [25, Q], 紫菜湯: [10, ''], 橘子: [15, Q], 螢光咖哩飯: [40, Z, .15, '黃褐'], 炒豆芽: [20, Q], 貢丸湯: [15, ''], 蘋果: [15, ''], 三杯雞: [35, ''], 地瓜葉: [25, Q, 0, '墨綠'], 酸辣湯: [15, Z, .22], 芭樂: [20, Y], 燴飯: [35, ''], 麻婆豆腐: [25, Z, .2], 冬瓜湯: [10, ''], 西瓜: [15, K], 滷肉飯: [40, ''], 大陸妹: [20, Q], 綠豆湯: [20, K], 紅龍果: [25, Q, 0, '紫紅'], 涼麵: [35, Z, .22], 炸魚排: [30, Y], 味噌湯: [10, ''], 鳳梨: [15, Q], 糖醋排骨: [35, ''], 菠菜: [25, Q, 0, '墨綠'], 養樂多: [10, K] };
  const MORN = [['饅頭', '荷包蛋', '豆漿', '炒麵'], ['稀飯', '麵筋', '滷蛋', '地瓜'], ['吐司', '熱狗', '奶茶', '水煮蛋'], ['飯糰', '米漿', '小籠包', '茶葉蛋'], ['蘿蔔糕', '玉米濃湯', '火腿', '豆漿']];
  const MAIN = [['防彈豬排', '大陸妹', '冬瓜湯', '橘子'], ['帶毛豬腳', '高麗菜', '玉米濃湯', '香蕉'], ['炸雞腿', '空心菜', '紫菜湯', '橘子'], ['螢光咖哩飯', '炒豆芽', '貢丸湯', '蘋果'], ['三杯雞', '地瓜葉', '酸辣湯', '芭樂'], ['燴飯', '麻婆豆腐', '冬瓜湯', '西瓜'], ['滷肉飯', '大陸妹', '綠豆湯', '紅龍果'], ['涼麵', '炸魚排', '味噌湯', '鳳梨'], ['糖醋排骨', '菠菜', '養樂多', '香蕉']];
  // 誰看到了：每件糗事的目擊人數
  const WIT = { 舉手被罵: 100, 在草叢裡被蚊子叮屁股: 2, 被看光: 1, 被假班長騙: 3, 嗆到真班長: 4, 被配音笑場: 9, 跟輔導長對看: 1, 被排隊的人罵: 6, 被班長點名: 1, '被抓到落跑，罰刷廁所': 100, 開溜被抓: 100, 罰伏地挺身: 100, 早點名恍神: 100, 抱三角形棉被罰站: 200, 放屁失誤: 1, 在防毒面具裡放屁: 1, 害全連陪葬: 0, 被迫夾斷: 1, 沒沖就跑: 1, S腰帶掉進馬桶不敢撿: 3, 答數接錯: 100, 國歌放到一半亂動: 100, 對嘴被抓: 100, 起歌搶拍: 100, 舉左手答右: 100, 幫鄰兵答右: 100, 進餐廳喊錯: 100, 被趕下靶台: 100, 被志願役班長噴飛: 100, 行軍走錯腳: 20, 全連伏地挺身重來: 100, 集合遲到: 100, 服儀不整: 100, 打到隔壁靶: 6, 借賴打被電: 12, 頭髮全沒了: 5, 夾到一半漏氣: 2, 跟著操基本教練: 12 };
  // 會得罪鄰兵的事：害全連被操，或是直接害到人。只在心裡算，不跟玩家講
  const HATE = { 國歌放到一半亂動: 1, 早點名恍神: 1, 舉左手答右: .5, 進餐廳喊錯: 1, 起歌搶拍: .5, 集合遲到: 1, 害鄰兵踩到: 2, 用飲用水桶洗手: 2, '害全連撿 BB 彈': 1.5, 害鄰兵背黑鍋: 2, 雨衣排氣傷及無辜: .5, 踩掉前面的鞋: .5, 多問一句大地震: 1, 全連伏地挺身重來: 1 };
  const DUTY = [['倒垃圾', ''], ['打水', ''], ['下菜', ''], ['搬器材', ''],
    ['打掃一連中山室', '一連的人坐在旁邊看你掃。'], ['佈置懇親會場', '排椅子，拉紅布條。'], ['掃落葉', ''], ['清理截油槽', '油塊浮在上面，很臭。']];

  // 課目：[名稱, 畫面, 說明, 認真做時肚子的負擔(分), 偷懶的說法]
  const LESSON = [['壺鈴平舉', 'bell', '四十五下合格。', 12, '舉一半就放下'], ['平板撐體', 'prone', '撐一百秒。', 14, '屁股偷偷翹高休息'], ['仰臥捲腹', 'mat', '每捲一下，肚子就擠一下。', 18, '只動脖子'], ['二十公尺漸進式折返跑', 'cone', '嗶聲越來越快。', 14, '沒踩線就折返'], ['抓背與坐姿體前彎', 'mat', '坐著，手往前伸。', 12, '說筋太緊'],
    ['快速反應射擊', 'gun', '臥、跪、立，一百零五秒。', 12, '慢慢走過去'], ['近戰格鬥', 'fight', '兩人一組對練。', 16, '跟鄰兵套招'], ['戰傷救護', 'tccc', '你當傷患，被人拖來拖去。', 8, '裝昏睡一下'], ['化生放核防護', 'mask', '戴防護面具。', 6, '頭帶沒拉緊'], ['手榴彈投擲', 'nade', '二十五公尺合格。', 14, '假裝手痠'],
    ['單兵戰鬥教練', 'prone', '「砲擊！」臥倒，匍匐前進。', 18, '躲在土堤後面'], ['大部分解與結合', 'strip', '把槍拆開再裝回去。', 10, '偷看鄰兵怎麼裝'], ['學科測驗', 'exam', '考卷發下來了。', 4, '偷瞄旁邊'], ['軍法紀宣教', 'exam', '投影片第一頁寫著：共八十七頁。', 2, '睜著眼睛睡覺'], ['保密防諜教育', 'exam', '講師說這個不能講，然後講了五十分鐘。', 2, '假裝抄筆記'], ['伏地挺身', 'prone', '計時兩分鐘。', 14, '膝蓋偷偷著地'], ['三千公尺跑步', 'cone', '繞營區跑。', 20, '混在人群裡用走的']];

  const OPEN = /射擊|單兵戰鬥|折返跑|三千|手榴彈/; // 一定要在戶外上的課。下雨多半改掉，其他課搬進室內
  // 國歌（孫中山，公共財）。升旗時放，全連立正。
  const ANTHEM = ['三民主義，吾黨所宗，', '以建民國，以進大同。', '咨爾多士，為民前鋒，', '夙夜匪懈，主義是從。', '矢勤矢勇，必信必忠，', '一心一德，貫徹始終。'];
  // 開發財車的小蜜蜂賣的：[品名, 拉肚子機率, 多少公克]
  const TRUCK = [['大杯冰紅茶', .35, 25], ['雞塊', .35, 45], ['熱狗捲', .3, 45], ['雞塊配冰奶茶', .5, 55]];
  // 雨天班長講的故事：[開頭, 你問, 結尾]
  const TALE = [['「以前有個學長，十一天沒大。」', '第十二天呢？', '「你有沒有想過，為什麼我們連只有十五間？本來有十六間。」'], ['「我新訓的時候，喜歡過一個女生。」', '她現在在哪？', '「在我兄弟的結婚照裡。」全連安靜了，只剩雨聲。'], ['「有個兵站夜哨，聽到廁所有人說：衛生紙……」', '他有給嗎？', '「給了。隔天才知道，那間鎖了三年。」'], ['「我下部隊第一天，叫錯營長的名字。」', '叫成什麼？', '「叫成媽。」']];
  // 門後的宣導小卡：[種類, 內容, 選項]
  const CARD = [['反詐騙', '「班長絕對不會叫你去買遊戲點數。」', ['默念三遍', '想起昨天那個網友']], ['反毒', '「不認識的糖果不要吃。」', ['很有道理', '摸摸口袋裡的糖']], ['反酒駕', '「放假喝酒，鑰匙請交給媽媽。」', ['媽媽辛苦了', '算一下還有幾天放假']], ['找人聊聊', '「心裡悶，找輔導長，或打 1985。」下面有人寫：「大不出來也可以打嗎？」', ['在旁邊寫「可以」', '把電話記下來']], ['長官電話', '營長、連長、輔導長都在上面。連長的號碼被人塗掉一碼。', ['幫忙補上', '覺得這樣很好']]];
  // 今日附帶任務：[說明, 達成條件]。每天抽一個，都要是靠選擇做得到的
  const MISSION = [['用蹲式拉完', g => g.squat], ['用坐式拉完', g => !g.squat], ['中午以前拉完', g => g.fin < 720], ['不要讓全連看到你出糗', g => g.wit < 100], ['衛生紙用不到 4 張', g => g.used < 4], ['拉超過 250 公克', g => g.stool.g > 250], ['準時歸隊', g => !g.late], ['不能用力過猛', g => !g.strain], ['今天要有兩件好事', g => new Set(g.good).size >= 2], ['忍到下午兩點以後才拉', g => g.fin >= 840], ['拉完有洗手', g => !g.dirtyHand], ['意外不能超過三件', g => g.bad.length <= 3]];
  const mission = c => { const k = (c.seed >>> 3) % MISSION.length; return MISSION[k === 2 && c.urge > 700 ? 3 : k]; }; // 便意晚的日子不出「中午以前拉完」
  const ITCH = ['一隻蚊子停在你鼻子上。', '鼻水流到嘴唇了。', '前面那個開始晃。', '靴帶鬆了。', '後面有人放屁。', '左邊屁股好癢。', '蒼蠅在你耳朵旁邊繞。', '汗流進眼睛裡了。'];

  function* day(c, w) {
    const SCHED = w.sched = Day.SCHED.map(x => [...x]);
    const seg = t => { let i = SCHED.length - 1; while (i && SCHED[i][0] > t) i--; return i; }; // 課表每天不同，要查今天這份
    const gun = c.gun !== false, away = c.type > 0, gunEarly = gun && away && c.gunEarly, gunLate = gun && away && c.gunLate; // 只有打靶、行軍的日子，才會早餐前取槍、晚餐後還槍，帶著槍吃飯
    // 今天不用槍就沒有取槍、擦槍、還槍
    if (!gun) { SCHED[8][1] = '整隊、帶往教室'; SCHED[8][2] = 'tent'; }
    if (gunEarly) { [3, 8].forEach((i, n) => { SCHED[i][1] = n ? '打掃環境' : '軍械室取槍'; SCHED[i][2] = n ? 'clean' : 'armory'; }); }
    { const f = t => SCHED.find(x => x[0] === t); if (!gun) { f(1030)[1] = '收操、小盥洗'; f(1030)[2] = 'barrack'; } if (gunLate) { f(1030)[1] = '收操、小盥洗'; f(1030)[2] = 'barrack'; f(1120)[1] = '擦槍、還槍'; f(1120)[2] = 'armory'; } }
    const r = w.r, U = (a, b) => a + r() * (b - a), me = w.me, chance = p => r() < p, no = c.co + '連' + say(c.no), id = (c.co === '二' ? '52' : '53') + String(c.no).padStart(3, '0'), idSay = [...id].map(x => '洞么兩三四五六拐八鉤'[x]).join('');
    const g = w.g = { me, rainy: c.rain, log: [], paper: c.paper, food: 0, runny: false, color: '', bad: [], good: [], comfort: 0, clean: 100, used: 0, hands: 0, early: {}, smell: 0, bonus: 0, dry: false, late: 0, blocked: new Set(), delay: {}, amount: 0, hate: c.hate || 0 };
    // 早點名多半在早餐後、八點前，這樣就沒有打掃時間；其他日子照舊，0620 點完名再打掃
    const lateCall = chance(.75); if (lateCall) SCHED.splice(2, 4, [380, gunEarly ? '軍械室取槍' : '集合整隊', gunEarly ? 'armory' : 'tent'], [395, '帶隊唱歌進餐廳', 'march'], [400, '早餐', 'meal'], [425, '早點名', 'tent']);
    SCHED.find(x => x[2] === 'march')[3] = { eat: 1, gun: gunEarly ? 1 : 0 };
    // 洗澡一小時：不是晚餐後，就是晚上八點。剩下的是手機時間
    const bathE = !gunLate && chance(.5); { const f = t => SCHED.find(x => x[0] === t), P = f(1170); P[1] = '手機時間'; P[2] = 'phone'; if (bathE) { f(1120)[1] = '全連洗澡'; f(1120)[2] = 'bath'; SCHED.splice(SCHED.indexOf(f(1140)), 1); P[0] = 1180; } else SCHED.splice(SCHED.length - 1, 0, [1200, '全連洗澡', 'bath']); }
    { const wetL = !c.rain ? 1 : r() < .2 ? 1 : 0, L = shuf(LESSON.filter(x => (gun || !/射擊|單兵戰鬥|大部分解/.test(x[0])) && (wetL || !OPEN.test(x[0]))), r), P = ['上午第一堂', '上午第二堂', '上午第三堂', '下午第一堂', '下午第二堂', '下午第三堂', '體能訓練']; g.les = {}; [490, 540, 610, 810, 860, 930, 990].forEach((t, i) => { const x = SCHED.find(y => y[0] === t), l = i === 6 ? L.filter(y => /撐體|壺鈴|捲腹|折返|伏地|三千|抓背/.test(y[0]))[0] : L[i]; x[1] = `${P[i]}：${l[0]}`; x[2] = 'train'; x[3] = { d: l[0], a: l[1], in: c.rain && !OPEN.test(l[0]) ? 1 : 0 }; g.les[t] = l; }); }
    // 口袋小道具：paper 多三張、mint 不怕臭、wet 擦得乾淨、sugar 多憋半小時
    if (c.item === 'paper') g.paper += 3; if (c.item === 'sugar') { me.limit += 30; me.fade += 30; } g.mint = c.item === 'mint';
    Object.defineProperty(g, 'karma', { get() { return this.k_ || 0; }, set(v) { this.k_ = v; if (v) { this.helped = 1; this.hate = Math.max(0, this.hate - .5); } } });
    const scene = (type, o = {}) => { w.scene = g.pon ? { type, pon: 1, ...o } : { type, ...o }; };
    const note = x => g.log.push([w.t, x]), bad = (x, n = 1) => { g.bad.push([x, n]); wit(WIT[x] || 0); g.hate += HATE[x] || 0; }, wit = n => { g.wit = Math.min(200, Math.max(g.wit, n > 50 ? n : 0) + (n > 50 ? 0 : n)); }, days = c.days || 1;
    g.wit = 0; g.tag = new Set(); g.food += Math.min(7, days - 1) * 20;
    const u = () => (w.t - me.urge) / (me.limit - me.urge);
    g.mark = 0; const ask = (title, text, opts, more) => { g.mark = g.log.length; return { k: 'ask', title, text, opts, ...more }; }; // mark 之後才寫的紀錄，就是玩家剛剛那個選擇的結果
    const run = (mins, title, text, speed = 1.4, more) => ({ k: 'run', to: w.t + Math.max(DT, mins), title, text, speed, tap: mins >= 1 || text ? 1 : 0, ...more });
    const hold = m => { me.limit = Math.max(w.t < me.urge ? me.urge + 20 : w.t + 6, me.limit + m); // 屎意還沒來時，不能縮到比屎意還早
      me.fade = Math.max(me.limit + 12, me.fade + m); };
    const come = () => { if (me.urge > w.t) { me.limit -= me.urge - w.t; me.fade -= me.urge - w.t; me.urge = w.t; } };
    const skip = m => { const to = w.t + m; while (w.t < to) w.step(); }; // 事件之間默默過幾分鐘，時鐘才不會停在同一分鐘
    // 屎意消失：重新安排下一次。拉肚子的不會消失，只會出事。回傳 true 代表這天結束了
    function* lost() { if (w.t < me.fade) return false; if (g.runny) return true;
      g.gone = (g.gone || 0) + 1; note(g.gone > 1 ? '屎意又消失了。' : '屎意消失了。'); bad('把屎意憋到消失', 1);
      const i = yield ask(g.gone > 1 ? '它又走了。' : '屎意消失了。', pick(r, ['你夾得太久，它自己縮回去了。沒有留話。', '肚子突然很安靜，像被掛電話。', '剛剛還在敲門，現在門外沒有人了。']) + '只能等下一次。', [['多喝水，等它回來', ''], ['假裝沒這回事', '']]);
      me.urge = w.t + U(240, 420) * (i ? 1.1 : .9); me.limit = me.urge + Math.max(15, c.hold * .5); me.fade = me.limit + c.lag * .4; me.prog = 0; me.dur = Math.min(16, me.dur + 1); me.base = Math.round(me.dur); g.over = g.felt = 0; g.hard = 1; g.again = 1; g.hands = Math.max(0, g.hands - 1); return false; }
    const outing = t => c.type === 1 || c.type === 3 ? t >= 490 && t < 690 : c.type === 2 || c.type === 4 ? t >= 810 && t < 990 : false;
    const shoot = c.type === 1 || c.type === 2;
    if (c.type === 1 || c.type === 3) [2, 3].forEach(k => g.blocked.add(k)); if (c.type === 2 || c.type === 4) [6, 7, 8].forEach(k => g.blocked.add(k));

    function* sgt(title, text, opts = [['是，班長！', '']]) { const old = w.scene; scene('sgt', { duty: true }); const i = yield ask(title, text, opts); w.scene = old; return i; }
    // 有對錯的選擇題：opts 第一個是正解，每次順序不同，回傳它在 opts 裡的位置
    function* choose(title, text, opts, more) { const o = shuf(opts.map((x, i) => [x, '', i]), r); return o[yield ask(title, text, o.map(x => [x[0], x[1]]), { ans: o.findIndex(x => !x[2]), ...more })][2]; }
    const toMeal = x => x[2] === 'meal' && g.fed !== x[0] && w.t < x[0] + 8; // 還沒進門，先演帶隊過去
    const setScene = () => { const x = SCHED[seg(w.t)] || SCHED[SCHED.length - 1]; outing(w.t) ? scene(shoot ? 'range' : 'march') : toMeal(x) ? scene('march', { eat: 1, gun: armed() ? 1 : 0 }) : scene(x[2], x[3] || {}); };
    const place = () => outing(w.t) ? (shoot ? (g.far ? '營區外靶場' : '靶場打靶') : '行軍中') : toMeal(SCHED[seg(w.t)]) ? '帶隊進餐廳' : (SCHED[seg(w.t)] || SCHED[SCHED.length - 1])[1];
    const armed = () => gun && !g.noGun && w.t >= (gunEarly ? lateCall ? 392 : 412 : 485) && w.t < (gunLate ? 1138 : 1045) && (away || w.t < 688 || w.t >= 808); // 平常吃飯、午休不帶槍

    // 時間走到 to；途中處理便意、極限、舉手。回傳 false 代表這天結束了
    function* pass(to) {
      while (w.t < to) {
        setScene(); w.place = place(); if (w.t >= me.fade) { if (yield* lost()) return false; continue; } yield* sense(); if (g.stay) { scene(g.stay[0], g.stay[2] || {}); w.place = g.stay[1]; }
        const marks = [me.urge, me.limit, me.fade, (SCHED[seg(w.t) + 1] || [1e9])[0]].filter(x => x > w.t), next = Math.min(to, ...marks);
        const can = w.scene.type !== 'dark2' && w.t >= me.urge && g.hands < 3 && to - w.t > 6;
        const news = g.log.slice(g.mark).map(x => x[1]).filter(x => !/^開始有屎意|^超過極限了|^屎意回來了|被取消了/.test(x)).pop() || ''; g.mark = g.log.length; const st = w.t < me.urge ? [w.place + '。', ''] : u() < .5 ? ['有屎意了。', ''] : u() < 1 ? ['夾緊。', ''] : ['超過極限了。', ''];
        const hit = yield { k: 'run', tap: 1, to: next, title: st[0], text: news, speed: w.t < me.urge ? 45 : 24, btns: can ? [[outing(w.t) ? '報告班長，我想去草叢' : '舉手報告上廁所', '不一定會准']] : [] };
        if (hit === 0) { if (!(yield* hand())) return false; continue; }
        if (w.t >= me.fade) { if (yield* lost()) return false; continue; }
        yield* sense();
      }
      return true;
    }
    function* sense() { const m = g.log.length;
        if (w.t >= me.urge && !g.felt) { g.felt = 1; if (g.again === 2) { g.again = 0; note('下半場開始，屎意回來了。'); scene('bit', { k: 'half' }); yield ask('下半場開始了。', pick(r, ['留在裡面的那一半，想通了。', '它中場休息夠了，現在要上場。', '那扇門，又有人在裡面敲。']), [['這次一次解決', '']]); setScene(); } else if (g.again) { g.again = 0; note('屎意回來了。'); yield ask('它回來了。', pick(r, ['沒有道歉，也沒有解釋，就是站在門口。', '比上次更硬，也更有主見。', '這次你不敢再叫它等了。']), [['這次不會放你走', '']]); } else note('開始有屎意。'); }
        if (w.t >= me.limit && !g.over) { g.over = 1; note('超過極限了。'); }
        if (g.mark === m) g.mark = g.log.length; }
    function* hand() {
      const wild = outing(w.t), p = Math.max(.08, (wild ? .3 : .18) + .4 * Math.min(1, u()) - g.hands * .15); g.hands++;
      if (!chance(p)) { note('舉手報告，被班長罵回來。'); bad('舉手被罵', .5);
        const push = g.hands > 1; yield* sgt(`「${no}，你又怎樣！」`, pick(r, NO) + (push ? '「伏地挺身十下！」' : '')); if (push) hold(-15); return true; }
      if (wild) return !(yield* bush());
      note('舉手報告，班長准了。'); yield* sgt('班長看了你三秒。', pick(r, YES), [['謝謝班長！', '用跑的']]);
      const end = w.t + 9, done = yield* toilet({ name: '特准上廁所', start: w.t, end, hard: end, off: false, solo: true }); return !done;
    }

    // 菸友：菸在身上，賴打要跟班長借
    function* smoke(b) { g.smoked = 1; w.place = '吸菸區'; scene('smoke'); const pity = function* (t, x, n) { bad('借賴打被電', .6); note(n); yield* sgt(t, x, [['是，班長！', '']]); scene('smoke'); yield run(1, '伏地挺身二十下。', '菸在口袋裡，被你壓扁了。', 1.5); if (w.t > me.urge) hold(-6); };
      const i = yield ask('菸有，火沒有。', '賴打不能帶，要跟班長借。班長就站在垃圾桶旁邊，看起來心情普通。', [['「報告班長，請問有賴打嗎？」', ''], ['「班長，火。」', ''], ['跟別連的借', ''], ['算了，今天開始戒菸', '']]);
      if (i === 3) { g.tag.add('quit'); g.good.push('戒菸第一天'); note('站在吸菸區門口，決定戒菸。'); yield ask('你把菸盒塞回口袋。', '盒子上印著一片黑色的肺，看起來鬆了一口氣。', [['撐過今天再說', '']]); return; }
      const x = r(); let lit = 0;
      if (i === 0 && x < .38) { lit = 1; note('跟班長借到賴打。'); yield* sgt('班長把賴打丟過來。', '「抽完還我。上一個沒還的，現在在掃廁所。」', [['謝謝班長！', '']]); }
      else if (i === 0 && x < .72) { const j = yield* sgt('「賴打有啊。你菸呢，來一根。」', '班長的手掌打開，停在你面前。「借」這個字，在這裡沒有還的意思。', [['雙手奉上', ''], ['「報告，剩最後一根」', ''], ['「報告，沒有了」', '']]);
        if (j === 0) { lit = 1; g.good.push('跟班長交換物資'); note('班長跟你要菸抽，你跟他要火。'); }
        else if (j === 1 && chance(.6)) { lit = 1; note('最後一根菸，班長不忍心拿。'); yield* sgt('「……最後一根，你留著。」', '他把賴打放在你手上，轉過去看樹。這是他今天最溫柔的時候。', [['謝謝班長！', '']]); }
        else if (j === 1) { bad('最後一根菸被拿走', .6); note('最後一根菸，被班長抽掉了。'); yield* sgt('「那剛好。」', '他抽，你看。他還問你要不要聞。', [['……', '']]); return; }
        else return yield* pity('「沒有菸，你來吸菸區散步喔？」', '你胸前的口袋，有一個很方的形狀。', '跟班長說沒有菸，口袋的形狀出賣了你。'); }
      else if (i === 0) return yield* pity('「下課給你抽菸的嗎？」', '其實是。但是現在不能這樣回答。', '跟班長借賴打，先被罵一頓。');
      else if (i === 1) { if (x < .15) { lit = 1; note('對班長說「火」，他居然給了。'); yield* sgt('班長愣了一下。', '「……你膽子很大欸。」他真的拿出來了。', [['謝謝班長！', '']]); } else return yield* pity('「火？火什麼火！失火喔？」', '「來，伏地挺身，滅火！」', '對班長說「火」，被罰伏地挺身。'); }
      else if (x < .5) { lit = 1; note('跟別連的借到賴打。'); yield ask('別連的弟兄左右看了一下。', '他從襪子裡拿出一支賴打，還是熱的。', [['弟兄！', '']]); }
      else { note('去吸菸區，整區沒有一個人有火。'); yield ask('「我也在找火。」', '兩個連，十四個人，十四根菸，零個賴打。', [['一起站著', '']]); return; }
      if (lit) { g.tag.add('smoke'); scene('smoke', { lit: 1 }); yield run(Math.max(.25, Math.min(2.5, b.end - w.t - 1)), '呼——', '菸盒上有一片黑色的肺。你們對看了一眼，沒有說話。', .8); note('順利抽到菸。');
        if (w.t < me.urge && me.urge - w.t < 150 && !g.again && chance(.5)) { come(); g.felt = 1; note('抽到一半，屎意來了。'); yield ask('抽到一半，肚子醒了。', '老菸槍都知道，這一根是信號彈。', [['收到', '']]); }
        else if (w.t > me.urge) hold(-6); else if (chance(.4)) { note('撿了一地別人的菸蒂。'); yield* sgt('「地上那個菸蒂誰的！」', '不是你的。但是你離它最近。', [['我撿', '']]); } } }

    // ───── 靶台 ─────
    // 口令順序照真實靶台：起立、就位、裝子彈、開保險、射擊、關保險取下彈夾、驗槍
    // [口令, 說明, 正確動作, [錯的動作, 靶助怎麼罵, 1 是危險動作], 另一個錯的]
    const LANE = [['「射手就位！」', '你站在墊子後面，前面就是靶區。', '槍口朝前，走到墊子趴好', ['轉頭跟鄰兵比讚', '「槍口！槍口！你槍口在指誰！」', 1], ['整個人飛撲下去', '「你在跳水喔！槍是不是國家的！」']],
      ['「六發，裝子彈！」', '彈夾裡六發，靶助當著你的面數過。', '複誦「裝子彈！」，送上槍機', ['默默裝好，不出聲', '「複誦呢！嘴巴是不是也要我幫你裝！」'], ['彈夾反著塞', '「反了！反了！子彈要往後飛是不是！」']],
      ['「開保險！」', '你的大拇指在找那個鈕。', '轉到單發', ['轉到連發', '「你要拍電影喔！轉回來！」'], ['「報告，保險在哪？」', '「在你手上！從剛剛就在你手上！」']],
      ['「關保險，取下彈夾！」', '耳朵裡只剩下嗡嗡聲。', '關保險，取下彈夾', ['馬上站起來', '「誰叫你站起來！保險關了沒！」', 1], ['先看自己打幾發', '「看什麼看！靶不會跑！」']],
      ['「驗槍！」', '最後一步。靶助的臉靠過來了。', '槍舉到左胸前，檢查藥室', ['把槍管轉過來，用眼睛看', '「你在看望遠鏡喔！槍口不准對人，你也是人！」', 1], ['搖一搖，聽有沒有聲音', '「你在搖骰子喔！藥室！看藥室！」']]], ORDER = ['射手起立', '射手就位', '六發裝子彈', '開保險', '開始射擊', '關保險，取下彈夾', '驗槍'];
    function* lane() { if (!shoot || !gun || g.noGun || g.lane || !outing(w.t)) return; g.lane = 1; let miss = 0; const at = mad => { scene('lane', { mad }); w.place = '靶台'; }; at(0); note('輪到你上靶台。');
      yield ask('「射手起立！」', '輪到你這一組。靶助蹲在墊子旁邊，不看你的臉，只看你的手。', [['上靶台', '']]);
      // 做錯一次敲鋼盔，兩次（或危險動作）就拎下去空操。回傳 true 代表被趕下來了
      const wrong = function* (x) { miss += x[2] ? 2 : 1; at(1); if (miss < 2) { note('靶台上做錯動作，靶助敲了你的鋼盔。'); yield ask('靶助敲了你的鋼盔。', x[1] + '他還沒有放手。', [['是！', '']]); return false; } yield ask('靶助把你從墊子上拎起來。', x[1] + '「下去！靶台流程，回去空操到會！」', [['是！！', '']], { alert: '被趕下靶台' }); yield* dry(); return true; };
      const steps = function* (S) { for (const [t, x, ok, a, b2] of S) { at(0); const i = yield* choose(t, x, [ok, a[0], b2[0]]); if (i && (yield* wrong(i === 1 ? a : b2))) return true; } return false; };
      if (yield* steps(LANE.slice(0, 3))) return;
      if (w.t >= me.urge && chance(.6)) { hold(-8); wit(6); note('趴在靶台上，肚子先擊發。'); bad('在靶台上放屁', .4); at(1); yield ask('肚子先擊發。', '趴著，剛好壓到。靶助：「誰？還沒喊射擊，誰先開火！」', [['「報告，走火」', '']]); }
      let hit = 0; const H = [], shake = w.t >= me.urge ? 1.5 : 0;
      for (let n = 0; n < 3; n++) { const far = () => { const a = chance(.5) ? 1 : -1, b = chance(.5) ? 1 : -1; return [a * U(2.5, 5), b * U(2, 4.5)]; }, near = () => [U(-.5, .5), U(-.5, .5)], K = [far(), near(), far(), chance(.5) ? near() : far(), far()], A = { p: [], t: w.t, k: 'shot' }; for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) A.p.push([0, 1].map(q => Math.round((K[j][q] + (K[j + 1][q] - K[j][q]) * k / 4 + (k % 2 ? shake * (r() - .5) : 0)) * 100) / 100)); A.p.push(K[4]);
        scene('target', { h: [...H] }); w.place = '靶台'; const a = yield run(4, n ? `第 ${n * 2 + 1}、${n * 2 + 2} 發。` : '「開始射擊！」', n ? shake ? '憋氣。上面要憋，下面也要憋。' : '憋氣，不要急。' : '準星會晃。對到靶心，就擊發。', 1.25, { tap: 0, aim: A, btns: [['擊發', '']] }), x = a === 0 ? off(A) : 9, s = x <= 1.3 ? 2 : x <= 2.7 ? 1 : 0, i = Math.min(A.p.length - 2, Math.round((w.t - A.t) / DT)); hit += s; if (a === 0) for (let k = 0; k < 2; k++) H.push(k < s ? [U(-1.6, 1.6), U(-1.6, 1.6)] : [Math.sign(A.p[i][0] || 1) * U(4.4, 5.6), U(-3, 4)]); }
      if (yield* steps(LANE.slice(3))) return;
      scene('target', { h: H }); g.shots = hit; note(`打靶六發，中 ${hit} 發。`);
      if (hit > 5) { g.tag.add('ace'); g.good.push('六發全中'); yield ask('報靶：六發全中。', '靶助看了你一眼。這是他今天第一次沒有罵人。', [['「射手完畢！」', '']]); } else if (hit > 3) { g.good.push('打靶合格'); yield ask(`報靶：${hit} 發，合格。`, '靶助說：「還可以。」這是很高的評價。', [['「射手完畢！」', '']]); } else if (hit) { bad('打靶不合格', .4); yield ask(`報靶：${hit} 發。`, '靶助嘆了一口氣，比槍聲還大。', [['「射手完畢！」', '']]); } else { g.tag.add('gift'); bad('打到隔壁靶', .7); yield ask('報靶：零發。', '隔壁那張靶，六發子彈打出十二個洞。隔壁的射手很感動。', [['「射手完畢！」', '']]); } }
    function* dry() { g.tag.add('dry'); bad('被趕下靶台', 1.2); note('靶台流程做錯，被靶助趕下來空操。'); w.place = '靶場後方'; let ok = 0, last = -1;
      for (let n = 1; n < 6 && ok < 3; n++) { scene('dryrun'); let j; do j = r() * (ORDER.length - 1) | 0; while (j === last); last = j; const i = yield* choose(`空操靶台流程，第 ${n} 次。`, `「${ORDER[j]}」做完。「下一個口令是什麼！」`, [ORDER[j + 1], ...shuf(ORDER.filter((_, k) => k !== j && k !== j + 1), r).slice(0, 2)].map(x => '「' + x + '！」')); if (!i) ok++; else { yield run(3, '從頭再來。', '趴下，起立。趴下，起立。', 5); if (w.t > me.urge) hold(-5); } }
      scene('dryrun'); yield run(5, '對著空氣瞄準。', '槍裡沒有子彈，嘴巴要自己喊「砰」。', 5); note(ok > 2 ? '空操完畢，靶台流程會背了。' : '空操到最後，靶助先放棄了。'); yield* sgt(ok > 2 ? '「會了沒？」「會了！」' : '「……算了，你先喝水。」', ok > 2 ? '「很好，你的梯次打完了。下次再來。」' : '他坐下來，看著遠方的靶。', [['謝謝班長', '']]); }

    // 草叢：借馬桶那套拉屎流程，另外有選地點、挖坑、掩埋、找水洗手。回傳 true 代表今天結束
    function* bush() { scene('bush'); note('班長准了，帶著圓鍬進草叢。'); w.place = '草叢';
      yield ask('班長遞給你一把圓鍬。', '「走遠一點，自己挖自己埋。」', [['收下圓鍬', '']]);
      scene('wild', { v: 3 }); const sp = g.spot = yield ask('選一塊地。', c.rain ? '沒有門，沒有屋頂，雨會直接下在屁股上。' : '沒有門，沒有號碼，每一間都是空的。', [['芒草叢裡', ''], ['大樹後面', ''], ['土堤下面', '']]);
      scene('dig'); const dp = g.pit = yield ask('要挖多深？', '土很硬，圓鍬很鈍，肚子很急。', [['挖到膝蓋深', ''], ['意思意思挖兩下', ''], ['不挖了，來不及', '']]); if (dp < 2) yield run(dp ? .75 : 2.5, '挖。', dp ? '兩下。真的就兩下。' : '這是你入伍以來，挖得最認真的一次。', 1.2);
      let n = w.st.findIndex(s => s.bush); if (n < 0) n = w.st.push({ free: 0, dead: false, shut: Infinity, m: null, a: 0, dirt: 2, squat: true, bush: 1 }) - 1; w.sit(n); g.wild = 1; g.felt = 1;
      const v = { name: '草叢', start: w.t, end: w.t + 60, hard: w.t + 60, off: false, solo: true, vip: 1, bush: 1 }; g.win = v; note(['蹲進芒草叢。', '蹲在大樹後面。', '蹲在土堤下面。'][sp]);
      if (yield* sit(v)) return true; g.wild = 0; return false; }
    const plop = () => g.wild ? '啪' : '噗通';
    // 草叢裡會遇到的事：先看選的地點，再抽一件
    function bushEvents() { const sp = g.spot, at = o => scene('wild', { v: sp, ...o });
      const A = [function* () { at({ who: 'mate' }); const i = yield ask('隔壁那叢草，也在動。', '「……弟兄？」「……弟兄。」', [['「你也是？」', ''], ['裝成風吹的', '']]); if (i) note('草叢裡遇到另一個弟兄，兩個人都裝成風。'); else { g.good.push('草叢裡的弟兄'); g.karma = 1; note('草叢裡遇到另一個弟兄，聊了兩句。'); } },
        function* () { at({ who: 'dog' }); const i = yield ask('一隻狗坐在你面前。', '牠看著你，你看著牠。現在誰先眨眼誰就輸了。', [['瞪回去', ''], ['小聲說「去，去」', '']]); if (chance(i ? .5 : .25) && g.paper) { g.paper--; bad('衛生紙被狗叼走', .6); note('蹲草叢的時候，一張衛生紙被狗叼走。'); yield ask('牠叼走一張衛生紙。', '跑得很快，尾巴搖得很開心。', [['還我！', '']]); } else { g.good.push('跟狗對看贏了'); note('在草叢裡跟一隻狗對看，牠先走了。'); } },
        function* () { bad('屁股被蚊子叮', .8); note('在草叢裡，屁股被蚊子叮了四包。'); yield ask('蚊子來了，一整班。', '牠們等這一刻，等了一個上午。', [['一手打，一手扶', '']]); }];
      const S = [function* () { g.clean -= 4; bad('屁股被芒草割到', .7); note('屁股被芒草割了一道。'); yield ask('芒草割到屁股了。', '風一吹，它又割一次。', [['往旁邊挪', '']]); },
        function* () { const i = yield ask('螞蟻排成一列，爬上你的靴子。', '帶隊的那隻，看起來像班長。', [['跺腳', ''], ['讓牠們先過', '']]); if (i) { g.good.push('讓路給螞蟻'); note('蹲在樹下，讓一整連螞蟻先過。'); } else { me.prog = Math.max(0, me.prog - .4); bad('跺腳跺到縮回去', .4); note('在樹下跺腳趕螞蟻，它縮回去一點。'); } },
        function* () { at({ who: 'line' }); wit(100); bad('全連在土堤上看你', 1.3); note('土堤上全連剛好停下來休息，往下看。'); const i = yield ask('土堤上，有一排鋼盔。', '部隊剛好停下來休息。全連往下看，你往上看。', [['敬禮', ''], ['拔一把草擋住臉', '']]); if (!i) g.tag.add('salute2'); }][sp];
      return [[.75, S], [.7, pick(r, A)]].filter(x => chance(x[0])).map(([, f], i) => ({ t: w.t + Math.max(1, me.dur * (.2 + i * .35 + r() * .15)), f })); }
    function* bury() { scene('dig', { b: 1 }); w.place = '草叢'; const i = yield ask('自己挖的，自己埋。', g.pit > 1 ? '可是你剛剛沒有挖。' : g.pit ? '坑比你想的淺，它比你想的高。' : '坑很深，剛剛好。', [['用圓鍬蓋土，踩平', ''], ['插一根樹枝當記號', ''], ['蓋兩片葉子就走', '']]);
      if (i < 2) yield run(1, '一鏟，兩鏟。', '你站了一下，不知道該說什麼。', 1.2);
      if (i === 1) { g.tag.add('grave'); g.good.push('後事辦得很莊嚴'); note('把它埋好，插了一根樹枝。'); } else if (!i) note('用圓鍬埋好，踩平。'); else note('蓋兩片葉子就離開草叢。');
      if (chance(i > 1 ? .6 : g.pit > 1 ? .3 : g.pit ? .15 : 0)) { g.tag.add('mine'); wit(12); bad('害鄰兵踩到', .9); note('有個鄰兵踩到你留在草叢裡的東西。'); yield ask('後面傳來一聲「靠！」', '一個鄰兵抬起左腳，慢慢看鞋底。全世界只有你知道答案。', [['走快一點', '']]); } }
    // 草叢沒有洗手台。回傳 0 有洗乾淨，1 沒有
    function* rough() { const i = yield ask('這裡沒有洗手台。', '你看看手，手也看看你。', [['倒自己水壺的水', ''], ['打開全連的飲用水桶', ''], ['在草上抹一抹', ''], ['直接歸隊', '']]);
      if (i === 0) { scene('wash', { k: 'flask' }); yield run(.75, '倒一點，搓一搓。', '水壺越來越輕。', 1); note('倒水壺的水洗手。'); if (chance(.4)) { bad('水壺空了', .4); yield* sgt('「取水壺！喝水！」', '全連仰頭。你也仰頭，但是沒有東西下來。', [['假裝吞一口', '']]); note('水壺的水拿去洗手，喝水的時候只能假裝。'); } return 0; }
      if (i === 1) { scene('wash', { k: 'bucket' }); w.place = '飲用水桶旁'; yield run(.75, '嘩——', '出水口開得很大。這是整個上午最舒服的一刻。', 1);
        if (chance(.65)) { scene('wash', { k: 'bucket', mad: 1 }); g.tag.add('bucket'); wit(100); bad('用飲用水桶洗手', 1.6); note('用全連的飲用水桶洗手，被全連看到。'); const j = yield ask('全連都看到了。', '一百個人拿著空水壺，看著你的手，再看著出水口。沒有人說話。', [['「報告，我有擦乾淨」', ''], ['慢慢把出水口關上', '']], { alert: '全連今天很討厭你' }); yield* sgt('「這桶水，現在誰要喝！」', j ? `「${no}，桶子扛回去重裝！全連等你！」` : '「沒有人問你擦了沒！你越講越臭！」', [['對不起……', '']]); }
        else { g.good.push('沒有人看到'); note('用飲用水桶洗手，沒有人看到。'); yield ask('沒有人看到。', '後來有人說，今天的水好像比較甜。', [['我不渴', '']]); } return 0; }
      note(i === 2 ? '手在草上抹一抹就歸隊。' : '從草叢出來，沒洗手。'); g.clean -= i === 2 ? 8 : 15; g.dirtyHand = 1; return 1; }

    // ───── 課間事件 ─────
    function* event(b, gapEnd, kind) {
      const nextK = b.k, room = outing(w.t), pool = [];
      const E = (weight, f) => pool.push([weight, f]);
      if (room) { E(5, bee); E(1, drink); E(1, borrow); E(.6, coffee); E(g.runny ? 0 : .8, gastro); E(g.runny ? 0 : .8, doc); E(1, brag); E(g.pon ? 1.4 : 0, trapped); E(g.pon ? 1.6 : 0, stink); }
      else { const noon = w.t < 1100; E(noon ? 2.4 : 0, dutyFree); E(noon ? 1.8 : 0, dutyForced); E(noon ? .8 : 0, bee); E(1, inspect); E(.9, cancel); E(g.dry ? 0 : .7, dry); E(days >= 3 ? .9 : 0, softener); E(noon ? .8 : 0, auntie); E(.6, collective); E(g.runny ? 0 : 1, gastro); E(noon ? .9 : 0, medic); E(2, recruiter); E(1.7, juguang); E(noon ? 1.3 : .5, comic); E(g.gym ? 0 : 1, gym); E(g.les[SCHED[seg(w.t)][0]] ? 3 : 0, lesson); E(1.1, drill); E(noon ? 1.1 : 0, sneak);
        E(g.runny ? 0 : 1.2, doc); E(1.6, brag); E(c.rain ? 2.4 : 0, tale); E(g.pon ? 1.2 : 0, trapped); E(g.pon ? 1.6 : 0, stink); E(w.scene.type === 'movie' || /測驗|宣教|防諜|分解|化生放/.test((g.les[SCHED[seg(w.t)][0]] || [''])[0]) ? 4.5 : 0, gomoku); E(c.rain ? 1.4 : 0, movie); E(w.st.filter(s => s.dead).length > 4 ? 1.2 : 0, crowd); E(noon ? 1 : 0, drink); E(.6, coffee); E(.8, pushup); E(.8, borrow); E(.8, song); E(.5, card); E(noon && !g.bald && gapEnd - w.t > 10 ? 1.9 : 0, hair); }
      E(w.t >= me.urge ? 1.4 : 0, cramp);
      const P2 = pool.filter(p => p[0] && (p[1].name === 'lesson' || !g['ev' + p[1].name])); let x = r() * P2.reduce((s, p) => s + p[0], 0); const f = P2.find(p => (x -= p[0]) < 0) || P2[0];
      g['ev' + f[1].name] = 1; return yield* f[1](); // 事件裡也可能拉完（醫務所、公差空檔……），結果一定要往外傳

      function* gastro() { scene('bit', { k: 'gastro' }); const i = yield ask('鄰兵抱著肚子回來。', '「早上拉五次了……餅乾要不要？」', [['吃一片', ''], ['默默往旁邊挪', ''], ['陪他去報告班長', '']]);
        note(i === 0 ? '吃了腸胃炎鄰兵的餅乾。' : i === 1 ? '跟腸胃炎鄰兵保持距離。' : '陪腸胃炎鄰兵去報告。'); if (i === 2) g.karma = 1; if (chance([.65, .18, .3][i])) { g.runny = true; g.pend = w.t + U(25, 70); g.virus = 1; } }
      function* softener() { const i = yield* sgt('「三天沒大便的，舉手！」', '醫官帶了軟便劑。沒有人動。', [['舉手領軟便劑', '好拉，也更急'], ['裝沒事', '']]); if (!i) { g.soft = 1; me.dur = Math.max(4, me.dur - 2); me.base = Math.max(4, me.base - 2); if (me.urge > w.t + 60) { const d = (me.urge - w.t) * .4; me.urge -= d; me.limit -= d; me.fade -= d; } else hold(-20); note('舉手領了軟便劑。'); } else note('假裝自己很順暢。'); }
      function* auntie() { g.early[nextK] = 5; note('熱食部阿姨叫班長放人。'); scene('bee'); yield ask('熱食部阿姨探頭進來。', '「班長，好了啦，東西要涼了。」提早五分鐘下課。', [['謝謝阿姨！', '']]); }
      function* collective() { const y = pick(r, ['二連', '三連']) + say(1 + (r() * 100 | 0)); g.blocked.add(nextK); note(`${y}脫隊去上廁所，全班連坐，下課取消。`); bad('被連坐取消下課', 1); yield* sgt(`「${y}！誰准你自己跑去上廁所的！」`, '「全班連坐，下一節不用下課！」', [['……', '']]); }
      function* crowd() { note('沒人承認塞馬桶，全連被叫進廁所站。'); g.delay[nextK] = 5; bad('全連擠廁所', 1); yield* sgt('「馬桶誰塞的？」', '沒人承認。「很好，全連進去廁所，體會一下什麼叫塞住！」', [['憋氣', '下次下課少五分鐘']]); }
      function* medic() { scene('medic'); const i = yield ask('鄰兵臉色發白，晃了兩下。', '「來個人，扶他去醫務所！」', [['我來扶！', ''], ['讓別人去', '']]); if (i) { note('沒去扶人。'); return; } note('扶鄰兵去醫務所。'); g.karma = 1; yield run(5, '扶著他慢慢走。', '', 5); g.paper += 2;
        if (w.t >= me.urge || me.urge - w.t < 60) { const j = yield ask('醫官：「廁所？裡面那間。」', '坐式，乾淨，有整捲衛生紙。', [['借用一下', ''], ['先不要', '']]); if (!j) { come(); g.felt = 1; w.st.push({ free: 0, dead: false, shut: Infinity, m: null, a: 0, dirt: 0, squat: false, vip: 1 }); w.sit(w.st.length - 1); const v = { name: '醫務所廁所', start: w.t, end: w.t + 18, hard: w.t + 18, off: false, solo: true, vip: 1 }; g.win = v; w.place = v.name; w.lim = v.hard; g.good.push('用到醫務所的廁所'); if (yield* sit(v)) { w.lim = null; return 'end'; } w.lim = null; } } else yield ask('醫官塞給你兩張衛生紙。', '', [['謝謝醫官', '']]); }
      function* lesson() { const l = g.les[SCHED[seg(w.t)][0]]; const i = yield ask(`課目：${l[0]}`, l[2], [['認真做', w.t > me.urge ? '肚子會更急' : ''], [l[4], '可能被抓']]);
        if (!i) { if (w.t > me.urge) hold(-l[3]); else if (l[3] > 13) { me.urge -= 6; me.limit -= 6; me.fade -= 6; } if (l[1] === 'mask' && w.t > me.urge && chance(.4)) { yield ask('你在面具裡放屁了。', '', [['……', '']]); bad('在防毒面具裡放屁', .5); } note(`認真上${l[0]}。`); }
        else if (chance(.4)) { yield* sgt(`「${no}！你在混是不是！」`, `「${l[0]}，加做一輪！全連看你做！」`, [['是，班長！', '']]); if (w.t > me.urge) hold(-l[3] - 8); bad(`${l[0]}偷懶被抓`, .7); note(`${l[0]}偷懶被抓，加做一輪。`); } else note(`${l[0]}偷懶，沒被發現。`); }
      function* drill() { scene('drill'); const i = yield ask('鄰兵學班長講話，班長就站在他後面。', '「這麼會喊？出列！立正！稍息！向右轉！」', [['憋笑', ''], ['笑出來', '']]);
        if (!i) { if (w.t > me.urge && chance(.5)) { hold(-10); note('看鄰兵被操基本教練，憋笑憋到肚子痛。'); } else note('鄰兵被操基本教練，你憋住了笑。'); } else { yield* sgt('「很好笑？一起來！」', '「立正！蹲下！起立！蹲下！」', [['一！二！', '下次下課少三分鐘']]); g.delay[nextK] = Math.max(g.delay[nextK] || 1, 4); if (w.t > me.urge) hold(-18); bad('跟著操基本教練', .8); note('笑出來，跟鄰兵一起操基本教練。'); } }
      function* sneak() { scene('vend'); const i = yield ask('飲料機就在轉角。', '班長去接電話了。', [['偷偷跑去投', '可能被抓'], ['算了', '']]); if (i) { note('沒有偷跑去投飲料機。'); return; } if (chance(.38)) { yield* sgt('咚。班長聽到了。', `「${no}，請我喝的嗎？交互蹲跳二十下！」`, [['……是', '']]); bad('偷跑投飲料被抓', 1); note('偷跑去投飲料機被抓，飲料被沒收。'); if (w.t > me.urge) hold(-12); } else { g.good.push('偷跑投飲料成功'); yield* vending(); } }
      function* recruiter() { scene('recruit'); const i = yield ask('招募士對你招手。', '「弟弟，有沒有考慮簽下去？裡面有冷氣。」', [['去吹冷氣', '可能錯過下課'], ['「報告，我想退伍」', '']]); if (i) { note('婉拒招募士。'); return; }
        const J = [['寫程式的', '「喔，那你會修印表機嗎？」'], ['超商大夜班', '「那你站夜哨很有經驗嘛！」'], ['剛畢業，還沒找', '他的眼睛亮了一下。'], ['家裡賣滷味', '「那伙房很需要你！」']], a = yield ask('「弟弟，外面做什麼工作的？」', '他拿出一張表，筆已經按好了。桌上的糖果往你這邊推了五公分。', J.map(x => [x[0], '']));
        let v = yield ask('「一個月薪水多少？」', J[a][1] + '他把計算機放到桌上。', [['「大概這樣」', '']], { dial: { min: 0, max: 150000, step: 5000, val: 30000, unit: '元' } }); v = v >= 200 ? Math.min(150000, (v - 200) * 5000) : 30000; const p = Math.max(.04, Math.min(.92, 1 - v / 95000)); scene('recruit', { v });
        if (chance(p)) { note(`跟招募士說月薪 ${v} 元，被他留下來聊。`); const j = yield ask('他按了一下計算機，轉過來給你看。', v < 25000 ? '「弟弟……坐。先喝水。糖果都給你。」' : '「你看，還包吃包住，連大便都不用水費。」', [['「我回去問我媽」', ''], ['先填意願書再說', '']]);
          if (j) { g.tag.add('career'); g.good.push('填了志願役意願書'); g.paper += 2; note('在招募站填了志願役意願書，拿到兩包面紙。'); yield ask('他跟你握手，握了很久。', '「歡迎加入。」你只是想吹冷氣。冷氣真的很冷。', [['我填的是意願，對吧？', '']]); } else if (chance(.5)) { g.delay[nextK] = 40; bad('招募聊太久', .7); note('跟招募士聊到錯過下課。'); yield ask('「那你媽電話幾號？」', '他真的要打。你們又聊了四十分鐘，主要是他在聊。', [['……', '']]); } else { g.paper += 1; g.good.push('招募送的小禮物'); note('招募士送了一包面紙，準時放人。'); } }
        else if (v >= 100000) { g.good.push('反過來被招募士問職缺'); g.tag.add('boss'); note(`跟招募士說月薪 ${v} 元，他問你公司還缺不缺人。`); yield ask('他把表收起來，坐直了。', '「弟弟……不是，先生。你們公司還缺人嗎？」他把整盤糖果都給你。', [['履歷先寄過來', '']]); }
        else { g.paper += 1; g.good.push('招募送的小禮物'); note(`跟招募士說月薪 ${v} 元，他嘆一口氣，送你一包面紙。`); yield ask('他按完計算機，默默按了歸零。', '「好啦，退伍加油。」他送你一包面紙，上面印著招募專線。', [['謝謝', '']]); } }
      // 莒光園地：後排的志願役班長也在看影片，看他自己的
      function* juguang() { scene('juguang'); const old = w.place; w.place = '中山室看莒光園地'; const i = yield ask('全連在看莒光園地。', '電視上在講保密防諜。後排的志願役班長也在看影片，看他自己的手機，一邊看一邊笑。是中國的 AI 幹片。', [['舉手：「報告，這樣有違保防！」', ''], ['偷看一眼', ''], ['專心看電視', '']]);
        if (i === 0) { scene('juguang', { k: 'blast' }); g.tag.add('spy'); bad('被志願役班長噴飛', 1.2); if (w.t > me.urge) hold(-10); note('看莒光園地時舉手說班長看中國 AI 幹片有違保防，被噴飛。'); yield ask('你被噴飛了。', '「貓在炒菜，是會炒出什麼國家機密！你這麼會保防，你去站大門！」小帽先飛出去，然後是你。', [['飛一下', '']], { alert: '保防意識太強，下課時間變短' }); g.delay[nextK] = Math.max(g.delay[nextK] || 1, 5);
          if (chance(.35)) { g.good.push('輔導長站在你這邊'); note('輔導長聽到了，把班長的手機收走。'); scene('juguang'); yield ask('輔導長從後門走進來。', '「什麼貓？我看看。」他看了很久，把手機收進口袋。「……這個，我帶回去研究。」', [['國家安全，人人有責', '']]); } }
        else if (i === 1) { scene('juguang', { k: 'peek' }); if (chance(.4)) { wit(12); bad('看幹片笑出聲', .5); note('偷看班長手機裡的 AI 幹片，笑出聲音。'); yield ask('一隻貓在炒菜，炒到變成三隻。', '你笑出來了。電視剛好播到很嚴肅的地方，全中山室轉過來看你。', [['假裝咳嗽', '']]); } else { g.good.push('看到三隻貓炒菜'); note('看莒光園地時，偷看班長手機裡的貓炒菜。'); yield ask('一隻貓在炒菜，炒到變成三隻。', '鍋子也長出了手。你不知道這是什麼，但是你想看下一集。', [['轉回來看電視', '']]); } }
        else { note('專心看完莒光園地。全連只有你一個人。'); if (chance(.3)) g.early[nextK] = 4; } w.place = old; }
      function* movie() { scene('movie'); const i = yield ask('雨太大，改看影片。', '中山室關燈了，後門沒人顧。', [['彎腰從後門溜去廁所', '可能被抓'], ['乖乖看影片', '']]); if (i) { note('在中山室看影片，睡了一下。'); return; } if (w.t < me.urge && me.urge - w.t > 60) { note('溜出去，但沒有屎意，又溜回來。'); return; } if (chance(.6)) { come(); g.felt = 1; note('趁關燈溜去廁所。'); g.good.push('成功開溜'); const h = Math.min(gapEnd, w.t + 22); if (yield* toilet({ name: '偷溜中', start: w.t, end: h, hard: h, off: false, solo: true })) return 'end'; } else { bad('開溜被抓', 1.5); note('開溜被抓。'); hold(-15); yield* sgt('手電筒照在你臉上。', `「${no}，要去哪？」`, [['報告，是……', '']]); } }
      function* drink() { yield* sgt('「取水壺！打開瓶蓋！」', '「五百西西，喝！喝完倒過來！」', [['喝', '']]); if (w.t > me.urge) hold(-10); else { me.urge -= 8; me.limit -= 8; me.fade -= 8; } note('照口令灌了五百西西的水。'); if (g.jug && !g.runny && chance(.35)) { g.runny = true; g.pend = w.t + U(35, 80); g.sick = '水壺'; note('是那個沒洗的水壺。'); } }
      function* card() { scene('bit', { k: 'card' }); const i = yield ask('地上有一張識別證。', '是鄰兵的。', [['偷偷塞還給他', ''], ['交給班長', '']]); if (!i) { g.karma = 1; note('把識別證還給鄰兵。'); } else { yield* sgt('「誰的識別證？」', '「證件都能掉，你怎麼沒把自己掉了？」', [['……', '']]); note('把鄰兵的識別證交給班長。'); g.karma = 0; g.hate += 1; } }
      function* bee() { const car = chance(.5), it = pick(r, car ? TRUCK : ITEM), who = '小蜜蜂'; scene(car ? 'truck' : 'bee');
        const i = yield ask(car ? '小蜜蜂開發財車來了！' : '小蜜蜂來了！', car ? `喇叭還在喊修理紗窗，阿伯把帆布一掀：「${it[0]}，剩最後兩份！」` : `「少年仔，${it[0]}要不要？」`, [['買！', '可能拉肚子'], ['忍住不買', '']]);
        if (i) { note(`忍住沒跟${who}買。`); return; } note(`跟${who}買了${it[0]}。`); g.food += it[2]; g.ate = 1; g.good.push('吃到' + who);
        if (chance(it[1])) { g.runny = true; g.pend = w.t + U(15, 50); } else g.color = g.color || '黃褐'; }
      function* finishDuty(d, forced) { // 出完公差：可能爽到，也可能錯過下課
        scene('duty', { d: d[0] });
        if (d[0] === '清理截油槽') { bad('清截油槽清到反胃', 1.2); g.smell++; note('清理截油槽，差點吐出來。'); yield run(4, '用水瓢撈油塊。', d[1], 5);
          const i = yield ask('味道衝上來了。', '旁邊的公差在乾嘔。', [['憋氣撈完', ''], ['「報告，我想吐！」', '']]);
          if (!i) hold(w.t > me.urge ? -15 : -5); else if (chance(.65)) { note('假借想吐，跑去廁所。'); yield* sgt('班長自己也捂著鼻子。', '「去去去！吐乾淨再回來！」', [['謝謝班長！', '']]); if (w.t >= me.urge || me.urge - w.t < 60) { come(); g.felt = 1; const h = Math.min(b.start, w.t + 14); if (yield* toilet({ name: '去吐一下', start: w.t, end: h, hard: h, off: false, solo: true })) return 'end'; return; } } else { yield* sgt('「我也想吐，我有吐嗎？」', '「繼續撈！」', [['……是', '']]); } }
        const x = r(), early = x < .42;
        if (early) { yield run(Math.min(12, gapEnd - w.t - 14), `${d[0]}中。`, d[1], 7);
          if (gapEnd - w.t > 12) { note(`${d[0]}提早做完，賺到空檔。`); g.good.push('爽公差'); yield ask('做完了，班長不見了。', '離下課還早，沒人管你。', [['太爽了', '廁所現在是空的']]);
            if (w.t >= me.urge || me.urge - w.t < 45) { come(); g.felt = 1; if (yield* toilet({ name: '爽公差空檔', start: w.t, end: b.end, hard: b.end, off: false, solo: true })) return 'end'; } } }
        else { const dl = x < .75 ? 40 : U(5, 9); g.delay[nextK] = dl; note(dl > 20 ? `${d[0]}拖太久，錯過下一次下課。` : `${d[0]}，下課會晚一點才脫身。`);
          if (dl > 20) bad('出公差錯過下課'); yield run(Math.min(8, gapEnd - w.t - 2), `${d[0]}中。`, d[1] + (dl > 20 ? '' : ''), 6); } }
      function* dutyFree() { const d = pick(r, DUTY); const i = yield* sgt(`「這個班出兩個公差，${d[0]}！」`, '可能錯過下課，也可能提早做完。', [['舉手', ''], ['低頭看鞋子', '']]);
        if (i) { note(`沒去出公差（${d[0]}）。`); return; } return yield* finishDuty(d); }
      function* dutyForced() { const d = pick(r, DUTY); yield* sgt(`「${no}！對，就是你，還看後面！」`, `「出公差，${d[0]}！」`, [['是，班長！', '']]); return yield* finishDuty(d, 1); }
      function* inspect() { for (let j = 8; j < 15; j++) w.st[j].shut = b.end; scene('sgt', { duty: true }); note('督導要來，一半廁所封起來。'); yield ask('「等一下有督導！」', '後面七間廁所封起來，誰都不准用。', [['……', '']]); }
      function* cancel() { g.delay[nextK] = 5; note('班長拖課五分鐘。'); yield* sgt('「我再補充兩點。」', '下課少五分鐘。', [['……', '']]); }
      function* dry() { g.dry = true; note('營區停水。'); yield* sgt('「注意！營區停水！」', '「上廁所自己提水沖！」', [['是！', '']]); }
      function* coffee() { scene('bit', { k: 'coffee' }); const i = yield ask('鄰兵從口袋摸出一罐冰咖啡。', '「剛偷買的，分你。」', [['喝', '拉得快，也更急'], ['不喝', '']]); if (!i) { me.dur = Math.max(4, me.dur - 2); me.base = Math.max(4, me.base - 2); hold(-30); note('喝了冰咖啡。'); } }
      function* pushup() { yield* sgt('「有人在講話喔？」', '「全連，伏地挺身預備！」', [['趴下', '']]); const n = yield* mash('全連，伏地挺身。', '二十下。班長在數，也在看。', '下！', 20, 1.5, n => scene('gym', { k: 'push', duo: 1, n })); if (w.t > me.urge) hold(-14);
        if (n > 19) { g.good.push('伏地挺身做滿'); note('全連一起做伏地挺身，你做滿二十下。'); } else if (n > 9) note(`全連一起做伏地挺身，你做了 ${n} 下，剩下的用喊的。`); else { bad('全連伏地挺身重來', .6); note('全連做伏地挺身，因為你偷懶，全部重來。'); yield* sgt('「有人趴著在休息喔？」', '「全連，從一開始！謝謝那位弟兄！」九十九個人都知道是誰。', [['對不起大家', '']]); if (w.t > me.urge) hold(-6); } }
      function* borrow() { scene('bit', { k: 'borrow' }); const i = yield ask('鄰兵小聲問：', `「借我兩張衛生紙。」你有 ${g.paper} 張。`, [['借他', ''], ['說沒有', '']]); if (!i) { g.paper = Math.max(0, g.paper - 2); g.karma = 1; note('借鄰兵兩張衛生紙。'); } else { g.hate += .5; note('騙鄰兵說沒有衛生紙。'); } }
      function* doc() { scene('doc'); const i = yield ask('隔壁床的鄰兵，入伍前是醫生。', '他從口袋摸出一顆藥丸，眼神很專業：「包你通。」', [['吞了', ''], ['「這什麼成分？」', ''], ['「我不敢，給班長好了」', '']]);
        if (i === 0) { if (chance(.75)) { g.runny = true; g.lax = 1; g.pend = w.t + U(25, 60); note('吞了醫生鄰兵的瀉藥。'); yield ask('「多久會有效？」', '他看了一下錶，往旁邊站了一步。', [['你為什麼要退後', '']]); } else { note('吞了醫生鄰兵的藥，結果是維他命。'); yield ask('「啊，拿錯了。」', '「那顆是維他命。你今天皮膚會很好。」', [['……謝謝醫生', '']]); } }
        else if (i === 1) { g.soft = 1; me.dur = Math.max(4, me.dur - 1.5); note('醫生鄰兵改開半顆，溫和一點。'); yield ask('他講了三分鐘。', '你只聽懂「腸子」和「自己保重」。最後他給你半顆。', [['半顆應該還好', '']]); }
        else if (chance(.5)) { g.good.push('班長吃了瀉藥'); g.early[nextK] = 5; note('班長沒收了瀉藥，自己吞了。後來沒人看到他。'); yield* sgt('「什麼藥？我看看。」', '他以為是喉糖，丟進嘴裡。十分鐘後，班長跑得比誰都快。', [['班長慢走', '']]); }
        else { note('醫生鄰兵的藥被班長沒收。'); yield* sgt('「藥可以亂給的喔？」', '「你醫生？」「報告，是。」班長想了很久，不知道要罵什麼。', [['是，班長！', '']]); } }
      function* brag() { scene('brag'); const kg = Math.round(U(130, 330) / 10) * 10; const i = yield ask('鄰兵一臉舒服地走回來。', '「剛剛那一坨，這麼大。」他用兩隻手比給你看，還捨不得放下來。', [['「教我」', ''], ['「細節可以不用講」', ''], ['「不信，晚上來比！」', '']]);
        if (i === 0) { me.dur = Math.max(4, me.dur - 1); note('鄰兵傳授拉屎心法。'); yield ask('「不要催它，要等它。」', '他說話的樣子像一個得道的人。你決定照做。', [['受教了', '']]); }
        else if (i === 1) { if (w.t > me.urge) hold(-10); note('被迫聽完鄰兵拉屎的細節。'); yield ask('他還是講了。', '「前段偏硬，中段很順，收尾漂亮，擦一張就白了。」你有點羨慕，肚子也有點感覺。', [['……恭喜', '']]); }
        else { g.bet = kg; note(`跟鄰兵打賭誰拉得大。他：約 ${kg} 公克。`); yield ask('「好啊，輸的叫贏的學長！」', `他自己估的：約 ${kg} 公克。旁邊三個人搶著當裁判。`, [['一言為定', '']]); } }
      function* stink() { const lv = g.reek || 1; scene('poncho', { reek: lv }); const i = yield ask(`這件小飛俠，${REEK[lv]}。`, pick(r, [['塑膠、汗水、發霉，三種味道分三層來。', '領口用奇異筆寫著民國九十幾年，後面沒有人寫洗過。'], ['上一個穿的人已經退伍了，他的味道沒有。', '體溫一上來，它就醒了。'], ['你開始想念廁所的空氣。', '旁邊的人沒有說話，但是都站到上風處了。']][lv - 1]), [['跟鄰兵換一件', ''], ['用嘴巴呼吸', '']]);
        if (i) { note(`在${REEK[lv]}的小飛俠裡用嘴巴呼吸了一節課。`); return; } const nv = 1 + (r() * 3 | 0); g.reek = nv; g.smell = Math.max(0, g.smell + (nv - lv) * .5); scene('poncho', { reek: nv });
        if (nv > lv) { bad('換到更臭的雨衣', .5); note(`跟鄰兵換小飛俠，${REEK[lv]}換成${REEK[nv]}。`); yield ask('換到更臭的了。', `從${REEK[lv]}換成${REEK[nv]}。鄰兵穿著你那件，深深吸了一口氣：「謝謝。」`, [['換回來啦', '']]); }
        else if (nv === lv) { note('跟鄰兵換小飛俠，兩件一樣臭。'); yield ask('一樣臭。', '只是臭的方向不同。你這件偏酸，他那件偏鹹。', [['白換了', '']]); }
        else { g.good.push('換到比較不臭的小飛俠'); note(`跟鄰兵換小飛俠，${REEK[lv]}換成${REEK[nv]}，賺到了。`); yield ask('換到比較不臭的。', `還是臭，但只有${REEK[nv]}。鄰兵的臉慢慢變綠，跟雨衣同一個顏色。`, [['不能反悔喔', '']]); } }
      // 五子棋：棋子下在線的交點，玩家點交點（200＋編號），選項 0 是隨便下
      function* gomoku() { scene('book'); if (yield ask('鄰兵把《成功本》推過來。', '橫線是印好的，他用識別證補上直線，就變成棋盤了。「輸的給兩張衛生紙。」', [['下！', '可能被抓'], ['專心上課', '']])) { note('沒跟鄰兵下五子棋，專心上課。'); return; }
        const A = Array(81).fill(0), stop = Math.min(gapEnd - 2, w.t + 25); let last = -1, n = 0, res = '';
        while (!res) { const a = yield ask(n ? '換你。' : '你先，黑的。', n ? '先連成五個的贏。班長還在前面。' : '點交叉點下棋。先連成五個的贏。', [['隨便下一手', ''], ['收起來', '']], { board: { A: A.slice(), last } });
          if (a === 1) { note('五子棋下到一半收起來。'); return; } if (a >= 200 && A[a - 200] !== 0) continue; last = a >= 200 ? a - 200 : Five.move(A, 1, r); A[last] = 1; n++; w.step(); w.step();
          if (Five.win(A, last)) { res = 'win'; break; } if (!A.includes(0) || w.t >= stop) { res = 'time'; break; } last = Five.move(A, 2, r); A[last] = 2; if (Five.win(A, last)) res = 'lose'; else if (n > 1 && chance(.045)) res = 'caught'; }
        g.nobook = res === 'caught' ? 1 : 0; const show = { board: { A: A.slice(), last } };
        if (res === 'win') { g.paper += 2; g.good.push('五子棋贏了'); g.tag.add('five'); note('上課下五子棋贏了，賺到兩張衛生紙。'); yield ask('五個，連起來了！', '你在桌子底下握拳。鄰兵默默數了兩張衛生紙給你。', [['承讓', '']], show); }
        else if (res === 'lose') { const p = Math.min(2, g.paper); g.paper -= p; note('上課下五子棋輸了，賠了衛生紙。'); yield ask('他連成五個了。', p ? `你數了 ${p} 張衛生紙給他，手有點抖。` : '你沒有衛生紙可以賠。他說算了，看起來更可憐你。', [['再來啊', '']], show); }
        else if (res === 'time') { note('五子棋下到下課，沒分出勝負。'); yield ask('沒時間了。', '這盤先記著。', [['下次再戰', '']], show); }
        else { wit(12); bad('下五子棋被抓', 1); if (nextK === 10) g.delay[10] = 25; else { g.blocked.add(nextK); g.pun = nextK; } note('下五子棋被抓，下課沒了。'); yield* sgt('「黑的下這裡就贏了。」', `班長不知道在後面站了多久。「${no}，這麼愛畫線？下課不用下了，整本畫完。」`, [['是，班長……', nextK === 10 ? '手機時間少一截' : '下次下課沒了']]); } }
      function* tale() { scene('story'); const i = yield ask('雨下不停，全連在帳篷下發呆。', '班長拉了一張板凳坐下：「閒著也是閒著，跟你們講個故事。」', [['認真聽', ''], ['放空，看雨', ''], ['「報告，是鬼故事嗎？」', '']]);
        if (i === 1) { if (chance(.4) && w.t < me.urge) { me.urge -= 15; me.limit -= 15; me.fade -= 15; note('看雨看到恍神，水聲聽久了有點想上廁所。'); } else { hold(12); note('在帳篷下看雨，肚子也安靜下來。'); } return; }
        const T = i === 2 ? TALE[2] : pick(r, TALE); yield ask(T[0], '全連往前挪了半步。', [[T[1], '']]); yield ask('班長看著外面的雨。', T[2], [['……', '']]); g.good.push('聽班長講故事'); note('下雨，全連在帳篷下聽班長講故事。'); if (chance(.4)) { g.early[nextK] = 4; } }
      function* trapped() { scene('bit', { k: 'gas' }); const i = yield ask('你在小飛俠裡放了一個屁。', '雨衣不透氣。整件只有一個出口，就在你的下巴。', [['掀下擺通風', ''], ['跟它共存', '']]); if (i === 0) { wit(6); note('掀雨衣通風，後面那排往後退。'); bad('雨衣排氣傷及無辜', .5); } else { g.smell++; note('在雨衣裡跟自己的屁相處了一節課。'); } if (w.t > me.urge) hold(6); }
      function* song() { yield* marchSong(); }
      // 髮婆：讓你標哪裡要留，最後都剃光。z 是五個位置，0 留、1 修短、2 剃掉
      function* hair() { const appt = chance(.55); scene('barber', { on: 'come' }); const a = yield ask('髮婆來了。', '她提著電剪站在教室門口，看了一圈，手指停在你身上。「阿弟，頭髮太長了。」' + (appt ? '你週末已經約好設計師了。' : ''), [[appt ? '「我週末有預約了」' : '「我上週才剪」', ''], ['縮到鄰兵後面', ''], ['乖乖跟她走', '']]);
        yield ask(['「週末是週末，今天是今天。」', '「躲什麼，我看得到你的頭髮。」', '「乖。」'][a], '班長在旁邊點頭。一次六十八元，沒有人問你要不要。', [['坐上塑膠椅', '']]);
        const z = [0, 0, 0, 0, 0]; let n = 0; for (;;) { scene('barber', { on: 'mark', z: [...z] }); const i = yield ask(n > 8 ? '「阿弟啊，你畫好了沒？」' : '「來，要怎麼剪，跟我講。」', '點頭上的位置來標：留、短、剃。她點點頭，看起來很專業。', [['就照這樣剪', '']], { zones: 1 }); if (i < 200 || i > 204) break; z[i - 200] = (z[i - 200] + 1) % 3; if (++n > 15) break; }
        scene('barber', { on: 'cut' }); yield run(1.5, '嗡——', '她從正中間推下去。你們的溝通，到這裡結束。', .7); g.bald = 1; g.tag.add('bald'); const kept = z.filter(x => !x).length; scene('barber', { on: 'bald' });
        const i = yield ask('「阿弟啊，這樣比較清爽！」', !n ? '你什麼都沒標，她什麼都沒留。' : z.every(x => x > 1) ? '你標全部剃掉。今天終於有人照你的意思做事。' : kept ? `你說 ${kept} 個地方要留。她留了 0 個。` : '你說修短就好。她覺得，這樣最短。', [['付六十八元', ''], ['摸摸頭', '']]);
        bad('頭髮全沒了', .4); if (i) g.good.push('頭很好摸'); note(appt ? '被髮婆抓去剃光頭。週末的設計師，不用來了。' : '被髮婆抓去剃光頭，花了六十八元。'); }
      function* cramp() { scene('bit', { k: 'cramp' }); const i = yield ask('肚子突然一陣絞痛。', '', [['全力夾緊', '憋更久，會變硬'], ['放個屁', '有風險']]);
        if (!i) { if ((yield run(1, '夾緊！', '按住，不要放。', .3, { tap: 0, clench: 1, btns: [['鬆開', '']] })) === 0) { hold(-10); bad('夾到一半漏氣', .5); note('夾到一半鬆掉，漏了一聲。'); yield ask('噗。', '旁邊三個人同時抬頭。', [['看天空', '']]); } else { hold(35); g.hard = 1; note('全力夾緊，撐過一波。'); } } else if (g.runny && chance(.6)) { hold(-40); g.clean -= 25; bad('放屁失誤', 2); note('賭輸了，內褲有點狀況。'); } else { hold(12); note('放了一個無聲的屁，周圍開始互看。'); } }
    }

    // ───── 不是按鈕的小遊戲 ─────
    // 連點：mins 分鐘內點 goal 下。foe 是對手最後會做到幾下，sc(n) 換畫面。回傳點了幾下
    function* mash(title, text, btn, goal, mins, sc, foe = 0) { const t0 = w.t, end = t0 + mins; let n = 0; sc(0);
      while (w.t < end && n < goal) { if ((yield run(end - w.t, title, text, mins / 8, { tap: 0, mash: { n, goal, foe, t: t0, m: mins }, btns: [[btn, '']] })) !== 0) break; sc(++n); }
      return n; }
    // 擦刷：手指滑過 data-z 的地方，一下算一次。d 是每塊還要幾下，回傳有沒有全部清完
    function* rub(d, title, text, stop, sc) { let at = 0; for (let n = 0; n < 60 && d.some(x => x); n++) { sc([...d], at); const i = yield ask(title, text, [[stop, '']], { zones: 1, rub: 1 }); if (i < 200) return false; const k = i - 200; if (d[k]) { d[k]--; at = k; } } return !d.some(x => x); }
    // 指針停在中間：按得準回傳 true
    function* timing(title, text, btn) { const s = chance(.5) ? 1 : -1, A = { p: [5, 3, 1, -1, -3, -5, -3, -1, 1, 3, 5].map(x => [x * s, 0]), t: w.t, k: 'cut', snd: 'knock' }; return (yield run(2.5, title, text, .9, { tap: 0, aim: A, btns: [[btn, '']] })) === 0 && off(A) <= 1; }
    // 打蟲：蟲會換位置，點到才算
    function* swat(x, title, text) { me.pause = 1; let ok = 0, last = -1; for (let n = 0; n < 5 && !ok; n++) { let p; do p = r() * 6 | 0; while (p === last); last = p; at(x, { p }); if ((yield run(.5, title, text, .42, { tap: 0, zones: 1, btns: [] })) >= 200) ok = 1; } me.pause = 0; return ok; }
    // 坐在馬桶上遇到的事：在原本的隔間上疊一層圖
    const at = (x, o = {}) => { const s = w.scene && w.scene.type === 'stall' ? w.scene : { type: 'stall' }; w.scene = { ...s, x, ...o }; };

    // 行軍答數：一是左腳，噁和痾是右腳。每分鐘一拍，前後差一格都算準
    function* cadence(go) { if (g.beat || shoot && go !== 1 || !outing(w.t) || !chance(.7)) return; g.beat = 1; const S = [...'一噁一噁一痾一噁一噁一痾'], sc = (k, x) => scene('march', { s: S[k] || '', k: x }); sc(-1);
      if (yield ask('隊伍走散了。', '班長回頭看了一眼：「答數！一噁一噁一痾！左腳是一，跟上！」', [['認真走', ''], ['混在中間，腳有動就好', '']])) { if (chance(.4)) { bad('行軍走錯腳', .4); note('行軍混在中間走，被看到走錯腳。'); yield* sgt('「你那是什麼腳！」', '「一百個人左腳，你一個人右腳。你在倒著走是不是！」', [['報告，換腳！', '']]); } else note('行軍混在中間走，沒有人發現你同手同腳。'); return; }
      const t0 = w.t + 1.5, end = t0 + S.length, hit = Array(S.length).fill(0); let tip = '字碰到黑線，就踩那隻腳。';
      while (w.t < end) { const a = yield run(end - w.t, '「一噁一噁一痾！」', tip, 1.25, { tap: 0, beat: { t: t0, s: S.join(''), hit: [...hit] }, btns: [['左腳', ''], ['右腳', '']] }); if (a !== 0 && a !== 1) break;
        const i = Math.round((w.t - t0) / DT), k = Math.floor((i + 1) / 4), near = ((i + 1) % 4 + 4) % 4 < 2; if (k < 0 || k >= S.length || hit[k]) continue; if (!near) { tip = '太急了。'; continue; } hit[k] = a === k % 2 ? 1 : 2; tip = a === k % 2 ? '有在拍子上。' : '踩錯腳了。'; sc(k, a); }
      const n = hit.filter(x => x === 1).length; sc(-1);
      if (n > 9) { g.good.push('答數踩得很準'); g.tag.add('beat'); note(`行軍答數，十二拍踩中 ${n} 拍，全連跟著你走。`); yield ask('全連的腳步聲，變成一個聲音。', `十二拍，中 ${n} 拍。班長沒有回頭，但是他也跟著踩了。`, [['一噁一噁一痾', '']]); if (w.t > me.urge) hold(8); }
      else if (n > 5) { note(`行軍答數，十二拍踩中 ${n} 拍。`); yield ask('大致上有在走路。', `十二拍，中 ${n} 拍。後面那個一直踩到你的鞋跟。`, [['繼續走', '']]); }
      else { bad('踩掉前面的鞋', .5); note('行軍踩錯拍子，把前面鄰兵的鞋踩掉了。'); yield ask('你把前面的鞋踩掉了。', '他一隻腳穿著靴子，一隻腳穿著襪子，回頭看你。', [['對不起', '']]); } }

    // 跟輔導長說想反攻大陸：他不罵人，他問你有沒有計畫。回傳 'end' 代表在他那邊拉完了
    function* attack(b) { g.tag.add('attack'); scene('plan'); note('跟輔導長說你想反攻大陸，他拿出地圖。');
      const i = yield ask('輔導長把熱可可放下來。', '安靜了五秒。他站起來，把門關上，從櫃子最下面拿出一張地圖。「……終於。你有什麼計畫？」', [['「游過去」', ''], ['「坐小蜜蜂的發財車」', ''], ['「先借個廁所」', '']]);
      if (i === 0) { bad('反攻計畫被退回', .3); note('反攻計畫：游過去。輔導長查了你的游泳成績。'); yield ask('他翻開你的資料。', '「你游泳鑑測，五十公尺，沒過。」他用紅筆在海峽中間畫了一個叉。「你會在這裡。」', [['那我先練水母漂', '']]); }
      else if (i === 1) { g.good.push('反攻計畫逗笑輔導長'); g.paper += 2; note('反攻計畫：坐小蜜蜂的發財車。輔導長笑到可可噴在地圖上。'); yield ask('「補給確實不是問題。」', '他說完就撐不住了，可可從鼻子噴出來，福建整個濕掉。他拿衛生紙給你：「擦一下，國土。」', [['收復兩張衛生紙', '']]); }
      else if (w.t >= me.urge || me.urge - w.t < 40) { come(); g.felt = 1; g.good.push('反攻前先解決民生'); note('反攻計畫第一步：先借輔導長的廁所。'); yield ask('「民生問題，優先。」', '他點點頭，好像這才是整個計畫裡最合理的部分。「出門右轉，八分鐘。」', [['謝謝輔導長！', '用跑的']]); const end = w.t + 9; if (yield* toilet({ name: '反攻前上廁所', start: w.t, end, hard: end, off: false, solo: true })) return 'end'; return; }
      else { note('跟輔導長借廁所，坐下去才發現沒有感覺。'); yield ask('「糧草未動，廁所先行。」', '他很感動。你坐了三分鐘，什麼都沒有。連肚子都還沒準備好。', [['時機未到', '']]); }
      if (w.t < b.end - 4 && chance(.45)) { wit(100); g.tag.add('general'); note('連長聽到你要反攻，叫你先把廁所攻下來。'); yield* sgt('門開了，是連長。', '「誰要反攻？很好，有志氣。先把一樓廁所給我攻下來。」他遞給你的不是槍，是刷子。', [['是！收復廁所！', '']]); const ok = yield* rub(Array.from({ length: 7 }, () => 1 + (r() < .4)), '收復第一間。', '按住，在污漬上來回刷。一寸都不能少。', '就地停戰', (d, at) => scene('scrub', { d, at, n: 1 }));
        if (ok) { g.good.push('收復一間廁所'); note('成功收復一樓廁所第一間。'); yield ask('第一間，收復了。', '連長看了看：「很好。照這個速度，明年可以打到第二間。」', [['還都有望', '']]); } else { bad('反攻在第一間停戰', .4); note('反攻行動，在第一間廁所停戰。'); } }
      else if (chance(.5)) { g.tag.add('general'); wit(100); note('輔導長把你的反攻計畫貼上壁報，全連都看到了。'); yield ask('你的計畫，上壁報了。', '標題是「我的志願」。旁邊那張寫的是想吃麥當勞，得票比你高。', [['時代變了', '']]); } }

    // 鄰兵自主訓練：不理他、單挑、大鯊魚
    function* gym() { if (g.gym) return; g.gym = 1; const bar = chance(.5), k = bar ? 'bar' : 'push', what = bar ? '單槓' : '伏地挺身'; scene('gym', { k });
      const i = yield ask(bar ? '鄰兵在床邊拉單槓。' : '鄰兵在床邊做伏地挺身。', bar ? '他把鋁床旁邊的毛巾架當單槓，毛巾還掛在上面。整排床跟著他一起晃。' : '「九十七、九十八……」你進來的時候，他是從九十開始數的。', [['裝作沒看到', ''], ['「來，單挑。」', ''], ['大鯊魚戳他', '']]);
      if (!i) { note(`鄰兵自己在練${what}，你從旁邊走過去。`); return; }
      if (i === 1) { const foe = 16 + (r() * 14 | 0), n = yield* mash(`跟鄰兵單挑${what}。`, '他也開始了。', bar ? '拉！' : '下！', foe + 1, 1.5, n => scene('gym', { k, duo: 1, n }), foe); scene('gym', { k }); if (w.t > me.urge) hold(-5);
        if (n > foe) { g.good.push('單挑贏了鄰兵'); g.tag.add('buff'); note(`跟鄰兵單挑${what}，${n} 比 ${foe}，贏了。`); yield ask(`${n} 比 ${foe}，你贏了。`, '他躺在地上看著天花板：「我剛剛有先熱身，不算。」', [['都給你講', '']]); }
        else { bad('單挑輸給鄰兵', .3); note(`跟鄰兵單挑${what}，${n} 比 ${foe}，輸了。`); yield ask(`${n} 比 ${foe}，你輸了。`, '他還在做。你已經用臉在擦地板了。', [['我讓你的', '']]); } return; }
      g.tag.add('shark'); scene('shark'); const ok = yield* timing('噹噹……噹噹……', '兩手合掌，慢慢靠近。指針到中間，就出手。', '大鯊魚！');
      if (ok) { g.hate += 2; g.good.push('大鯊魚命中'); wit(12); scene('shark', { k: 'hit' }); note(`鄰兵在練${what}，你用大鯊魚戳他，他跳得比單槓還高。`); yield ask('命中。', `他彈了起來，叫聲傳到隔壁連。落地之後，他一句話都沒有說，只是看著你。`, [['游走', '']]); }
      else { g.hate += 1; bad('大鯊魚被發現', .5); scene('shark', { k: 'turn' }); note('想用大鯊魚戳鄰兵，他先轉過來了。'); yield ask('他轉過來了。', '你的手還合著，停在半空中。', [['「我在祈禱」', ''], ['慢慢沉下去', '']]); } }

    // 鄰兵帶來的漫畫：用報紙包著，不畫內容。藏哪裡被抓的機率每天不同
    function* comic() { scene('comic', { k: 'give' }); const i = yield ask('鄰兵塞給你一包報紙。', '「懇親會帶進來的 A 漫。等一下要查櫃子，幫我藏一下。」報紙上用奇異筆寫著：《軍事地理》下冊。', [['幫他藏', ''], ['「我不熟地理」', ''], ['交給班長', '']]);
      if (i === 1) { g.hate += .5; note('鄰兵想把 A 漫寄放在你這裡，你說不熟地理。'); return; }
      if (i === 2) { g.hate += 2; bad('出賣鄰兵的 A 漫', .8); g.tag.add('snitch'); note('把鄰兵的 A 漫交給班長。'); scene('comic', { k: 'caught' }); yield ask('「《軍事地理》？下冊？」', '班長翻開第一頁，合起來，又翻開。「……沒收。我要仔細檢查。」鄰兵在後面看著你。', [['看地板', '']]); return; }
      const N = ['棉被裡', '枕頭套裡', '臉盆底下', '靴子裡', '內務櫃頂'], P = shuf([.15, .25, .35, .5, .65], r); scene('comic', { k: 'hide' }); let z = yield ask('要藏在哪裡？', '走廊有腳步聲。直接點房間裡的東西。', [['隨便塞', '']], { zones: 1 }); z = z >= 200 && z < 205 ? z - 200 : r() * 5 | 0;
      if (chance(P[z])) { scene('comic', { k: 'caught' }); wit(12); bad('A 漫被搜出來', .8); note(`幫鄰兵把 A 漫藏在${N[z]}，被班長搜出來。`); const j = yield ask(`「${N[z]}，怎麼有一本地理？」`, '班長翻開第一頁，合起來，又翻開。全寢沒有人呼吸。', [['「報告，我愛讀書」', ''], ['「報告，鄰兵的」', '']]);
        if (j) { g.hate += 2; yield* sgt('「你們兩個，都出來。」', '「書我先保管。要還多久，看它有幾頁。」', [['是，班長！', '']]); } else { g.karma = 1; g.good.push('幫鄰兵扛下來'); yield* sgt('「很好。地理考你。」', '「阿里山多高？」你答不出來。「書裡沒有寫喔？」', [['報告，還沒看到那頁', '']]); } }
      else { g.karma = 1; g.paper += 2; g.good.push('A 漫藏得很好'); note(`幫鄰兵把 A 漫藏在${N[z]}，班長沒有找到。`); scene('comic', { k: 'give' }); yield ask('班長走了。', `他翻了三個櫃子，就是沒有看${N[z]}。鄰兵塞給你兩張衛生紙當謝禮：「乾淨的，還沒用過。」`, [['我沒有要問', '']]); } }

    // 惡作劇：g.hate 是得罪鄰兵的程度，不會告訴玩家。越高越常被整，種類不重複
    const PK = {
      lace: function* () { scene('prank', { k: 'lace' }); wit(8); const i = yield ask('你站起來，整個人往前倒。', '左腳和右腳的鞋帶，被綁成一個很漂亮的蝴蝶結。', [['蹲下來解', ''], ['跳著去', '']], { alert: '你的鞋帶被動過手腳' });
        if (i) { if (chance(.5)) { wit(30); bad('跳著走跌倒', .6); note('鞋帶被綁在一起，跳著走，跌倒了。'); yield ask('第四步，你趴在地上。', '有人在後面數：「四步，新紀錄。」', [['爬起來', '']]); } else { g.good.push('兔子跳過關'); note('鞋帶被綁在一起，你跳著走完全程。'); } return; }
        const n = yield* mash('解鞋帶。', '這個結打得很專業。', '扯！', 14, 1, () => scene('prank', { k: 'lace' })); if (n < 14) { yield run(2, '還在解。', '最後是用牙齒咬開的。', 2); bad('鞋帶被綁在一起', .5); } note('兩隻靴子的鞋帶被綁在一起，蹲在地上解。'); },
      hat: function* () { const x = r() * 5 | 0, miss = []; scene('prank', { k: 'hat' }); const N = ['樹上', '窗台', '屋簷上', '垃圾桶裡', '水桶裡'];
        for (let n = 0; n < 3; n++) { const i = yield ask(n ? '不在這裡。' : '你的小帽不見了。', n ? '旁邊三個人同時抬頭看天空。' : '剛剛還在頭上。點你覺得它會在的地方。', [['不找了', '']], { zones: 1, ...(n ? {} : { alert: '你的小帽被藏起來了' }) }); if (i < 200) break; const k = Math.min(4, i - 200); yield run(1, '過去看看。', '', 1.6); if (k === x) { scene('prank', { k: 'hat', hit: x, miss: [...miss] }); g.good.push('找到自己的小帽'); note(`小帽被藏在${N[x]}，找到了。`); yield ask('找到了。', `它在${N[x]}，裡面多了一片落葉。`, [['戴回去', '']]); return; } if (!miss.includes(k)) miss.push(k); scene('prank', { k: 'hat', miss: [...miss] }); }
        wit(100); bad('小帽被藏起來', .8); note(`小帽被藏在${N[x]}，沒有找到。`); yield* sgt('「你的帽子呢？」', '「頭有帶來，帽子沒帶來？」全連都在忍笑，尤其是笑得最小聲的那三個。', [['報告，正在找！', '']]); },
      dry: function* () { scene('prank', { k: 'dry', id }); wit(40); yield ask('曬衣場最高的地方，掛著一件內褲。', `上面用奇異筆寫著學號：${id}。風很大，它飄得很好看。`, [['那是我的', '']], { alert: '你的內褲正在被全連瞻仰' });
        const n = yield* mash('跳起來拿。', '每次都差一點點。', '跳！', 16, 1.25, () => scene('prank', { k: 'dry', id })); if (n > 15) { g.good.push('救回自己的內褲'); note('內褲被掛在曬衣場最高的地方，跳了十六下拿回來。'); } else { wit(100); bad('內褲被掛起來', .8); note('內褲被掛在曬衣場最高的地方，全連都看過了。'); yield ask('跳不到。', '最後是別連的人拿曬衣竿幫你挑下來的。他還幫你拍了拍。', [['謝謝弟兄', '']]); } },
      note: function* () { scene('prank', { k: 'note' }); wit(100); g.tag.add('cheer'); const i = yield ask('你的背後，貼著一張紙條。', '「三天沒大，請幫我加油。」難怪整個早上，每個人經過都拍你的肩膀。', [['撕下來，貼到別人背上', ''], ['留著，他們是認真的', '']]);
        if (i) { g.good.push('被全連加油'); note('背後被貼「三天沒大，請幫我加油」，你決定留著。'); if (w.t > me.urge) hold(8); } else { g.hate += .5; note('背後被貼「三天沒大，請幫我加油」，你轉貼到鄰兵背上。'); } },
      salt: function* () { scene('prank', { k: 'salt' }); const i = yield ask('你喝了一大口水。是鹹的。', '不是有一點鹹，是可以煮麵的那種鹹。', [['吞下去，面不改色', ''], ['噴出來', '']]); g.jug = 0;
        if (i) { wit(20); bad('水壺被加鹽', .4); note('水壺被加了鹽，你噴了前面那個人一身。'); } else { g.good.push('面不改色'); note('水壺被加了鹽，你面不改色吞下去。'); yield ask('你又喝了一口。', '「今天的水不錯。」後面有人小聲說：「他是不是壞了？」', [['嗯，回甘', '']]); if (w.t < me.urge && me.urge - w.t > 30) { me.urge -= 12; me.limit -= 12; me.fade -= 12; } } },
      call: function* () { const i = yield ask('「欸，連長找你！」', '鄰兵的表情很認真。太認真了。', [['跑步去連長室', ''], ['「叫他過來找我」', '']]);
        if (!i) { scene('prank', { k: 'call' }); wit(8); yield run(1.5, '連長室。', '你敲了三下門，站好。', 1.5); bad('被騙去連長室', .6); note('鄰兵說連長找你，連長說他沒有。'); yield ask('「我沒有找你。」', '連長放下公文，看了你一下。「不過你來了，剛好，椅子幫我搬到樓下。」', [['是，連長！', '']]); yield run(2, '搬椅子。', '三張。樓梯口有人在幫你計時。', 2); }
        else if (chance(.25)) { scene('prank', { k: 'call' }); wit(100); bad('叫連長過來找你', 1.5); g.tag.add('invite'); note('你說「叫他過來找我」，連長真的過來了。'); yield* sgt('連長真的在你後面。', '「我過來了。你說。」', [['連長好……', '']]); }
        else { g.good.push('識破假傳令'); note('識破鄰兵的假傳令。'); yield ask('他笑了出來。', '「好啦，被你看出來了。」他轉身去騙下一個。', [['下次裝像一點', '']]); } },
    };
    const annoyed = p => Math.min(.6, p + g.hate * .06);
    function* prank() { const L = Object.keys(PK).filter(k => !(g.pk ??= []).includes(k) && (k !== 'salt' || !g.jug) && (k !== 'dry' || !c.rain)); if (!L.length || g.pk.length >= (g.hate >= 4 ? 3 : g.hate >= 2 ? 2 : 1)) return; const k = pick(r, L); g.pk.push(k); yield* PK[k](); }

    const CAN = ['冰咖啡', '冰奶茶', '運動飲料'];
    // 飲料機：直接點機台上的飲料。有時候零錢會被吃掉
    function* vending() { scene('vend', { p: 1 }); let i = yield ask('飲料機', '直接點你要的那一罐。', [['不投了', '']], { zones: 1 }); if (i < 200) { note('站在飲料機前面看了很久，沒有投。'); return; } i = (i - 200) % 3; scene('vend', { p: 1, on: i }); yield run(.5, '嗶。', '零錢掉進去，很清脆。', .8);
      if (chance(.18)) { let ok = 0; for (let n = 0; n < 3; n++) { scene('vend', { p: 1, on: i, eat: n + 1 }); const j = yield ask(n ? '還是沒有掉。' : '沒有東西掉下來。', ['機台上寫著「謝謝惠顧」。點機台，拍它。', '罐子往前傾了一點，停在那裡看你。', '它晃了一下，又站穩了。它的底盤比你好。'][n], [['認了，當作繳稅', '']], { zones: 1 }); if (j < 200) break; if (chance(.33)) { ok = 1; break; } if (n && chance(.2)) { wit(6); yield* sgt('「你在跟飲料機單挑？」', '「它站得比你還正。」', [['報告，它先動手的', '']]); break; } }
        if (!ok) { bad('零錢被飲料機吃掉', .5); g.tag.add('coin'); note('飲料機把零錢吃掉，什麼都沒掉下來。'); return; } g.good.push('把飲料拍下來了'); note('飲料機卡住，被你拍到掉下來。'); }
      scene('vend', { got: i }); yield run(1, '咚。', CAN[i] + '，冰的。', 1.6);
      if (i === 0) { me.dur = Math.max(4, me.dur - 2); me.base = Math.max(4, me.base - 2); if (w.t > me.urge) hold(-25); else { me.urge -= 10; me.limit -= 10; me.fade -= 10; } } else if (i === 1) { g.food += 20; if (chance(.28) && !g.runny) { g.runny = true; g.pend = w.t + U(20, 55); g.milk = 1; } } else { g.hard = 0; g.soft2 = 1; } note(`投了${CAN[i]}。`); }

    // ───── 下課自由活動 ─────
    // 點地圖去哪裡：0 廁所、1 飲料機、2 寢室、3 集合場找鄰兵。時間沒到可以一直逛。回傳 end 是拉完了，over 是這天結束了
    const SPOT = ['wc', 'back', 'dorm', 'front'], HEAR = ['「聽說隔壁連有人七天沒拉，拉出來那天全寢鼓掌。」', '「聽說班長以前也是新兵。」你們兩個都不太相信。', '「聽說晚餐有雞腿。」這句話，每天都有人說。', '「聽說化糞池會滿，是因為大家都太努力。」', '「聽說我們連有一個還沒大。」他看著你。原來你就是今天的八卦。', '「聽說今天會提早洗澡。」說的人自己先笑了。'];
    function* free(b) {
      let duty = pick(r, ['front', 'front', 'back', 'dorm']); const go = (m, t, x, s = 1) => run(Math.max(DT, Math.min(m, b.end - w.t)), t, x, s); let at = 'front', pee = 0; g.tip = null;
      const map = on => scene('map', { at, k: duty, ...(on ? { on } : {}) }), clean = lie => [...Array(15).keys()].filter(i => { const s = w.st[i]; return lie ? !w.usable(s) || s.dirt > 2 : w.usable(s) && !s.m && s.dirt < 2; });
      while (w.t < b.end - 2) {
        w.lim = null; if (w.t >= me.fade) { if (yield* lost()) return 'over'; continue; } yield* sense(); w.place = b.name; const urge = w.t >= me.urge; w.lim = urge ? b.hard : b.end; map(); const n = w.queue.length;
        let z = yield ask('下課，自由活動。', (urge ? `肚子在催了，大約要拉 ${Math.round(g.runny ? me.dur * .6 : me.base)} 分鐘。${n ? `廁所排隊 ${n} 人。` : ''}` : '肚子還沒動靜。') + '點地圖，想去哪就去哪。', [['坐著發呆', '']], { zones: 1 });
        if (z < 200) { w.lim = null; if (urge) note(`${b.name}：忍住。`); if (!urge && me.urge < b.end - 4) { if (!(yield* pass(me.urge + DT))) return 'over'; continue; } break; }
        z = (z - 200) % 4; const to = SPOT[z]; if (to !== at) { map(to); yield go(.25, ['跑去廁所。', '走去飲料機。', '走回寢室。', '走去集合場。'][z], '', .6); } at = to; map(); const met = duty === at && chance(.35); if (met) duty = pick(r, ['front', 'back', 'dorm'].filter(k => k !== at)); // 遇過班長，他就換地方站
        if (z === 0) {
          if (!urge) { scene('yard'); if (pee++) { if (pee === 2) yield ask('你又走到廁所門口。', '裡面的人看了你一眼。你沒有要上，但是你也不知道要去哪裡。', [['路過', '']]); yield go(2, '走一圈。', '裝作在散步。', 2); continue; } note('下課先去上個小號。'); yield go(2, '先上個小號。', pick(r, ['大的那個還在睡，不要吵它。', '旁邊的人一直往你這邊看。你往上看天花板。', '小便斗上面貼著：再靠近一點，你沒有那麼長。']), 1.6); continue; }
          note(`${b.name}：衝廁所。`); if (duty === 'front' && chance(.2)) yield* halt(b);
          if (!g.jam && w.t < b.end - 3 && chance(.12)) yield* jam();
          if (armed() && chance(.3)) yield* leaveGun(); g.ran = 1; if (yield* toilet(b)) return 'end'; if (yield* lost()) return 'over'; continue; }
        if (z === 1) { if (met) { yield* halt(b, 1); continue; }
          if (!g.lent && chance(.25)) { g.lent = 1; scene('path', { k: 'back' }); const i = yield ask('「欸，借十塊。」', '鄰兵卡在飲料機前面，手上只有十五塊。後面沒有別人，就你。', [['「十塊，拿去」', ''], ['「我趕時間」', ''], ['「我也想跟你借」', '']]);
            if (!i) { g.karma = 1; g.good.push('借鄰兵十塊'); note('在飲料機旁邊借鄰兵十塊錢。'); const L = clean(0); if (L.length) { g.tip = { i: pick(r, L), lie: false }; yield ask('「夠意思。」', `他壓低聲音：「廁所第 ${g.tip.i + 1} 間，我剛出來，很乾淨。」`, [['謝啦', '']]); } else yield go(.25, '「夠意思。」', '咚。他的飲料掉下來了。'); }
            else if (i === 1) { g.hate += .3; note('鄰兵要借十塊，你說趕時間。'); } else { note('鄰兵要借十塊，結果變成你跟他借。'); yield go(.25, '兩個人互看。', '飲料機的燈，照著兩個窮人。'); } continue; }
          g.vends = (g.vends || 0) + 1; if (g.vends > 2) { scene('vend', { p: 1 }); if (g.vends === 3) yield ask('你掏了掏口袋。', '一顆鈕扣，半張衛生紙。飲料機不收這個。', [['看看就好', '']]); yield go(2, '看飲料。', '冰的。你隔著玻璃看它。'); } else yield* vending(); continue; }
        if (z === 2) { scene('barrack');
          if (met) { const i = yield* sgt('「你的枕頭在睡覺。」', '班長站在你的床前面。枕頭歪了三度。', [['扶正，道歉', ''], ['「報告，我也想」', '']]); if (i && chance(.4)) { g.good.push('把班長逗笑'); note('下課回寢室遇到班長，跟他說你也想睡。'); yield go(.25, '「……快滾。」', '他轉過去，肩膀動了一下。'); } else { bad('下課回寢室被抓內務', .4); note('下課回寢室，剛好遇到班長在看內務。'); yield go(i ? 1.5 : .75, '把枕頭扶正。', i ? '順便把整排都扶正。' : '你跟枕頭說了聲對不起。', 1.6); } }
          else if (!g.fetched) { g.fetched = 1; g.paper += 2; note('下課回寢室，從櫃子裡翻出兩張衛生紙。'); yield ask('櫃子最裡面還有兩張。', '衛生紙。你忘記是哪一天藏的，但是今天的你，很感謝那天的你。', [['放進口袋', '']]); yield go(1, '關上櫃子。', ''); }
          else { scene('lie'); if (!g.napped) note('下課回寢室躺了三分鐘。'); g.napped = 1; yield go(3, '躺下去，三分鐘。', pick(r, ['棉被等一下要全部重折。你決定先不想這件事。', '你沒有睡著。你只是閉著眼睛，等哨音。', '上鋪的床板，你已經看出一張臉了。']), 2); } continue; }
        if (met) { yield* halt(b, 1); continue; }
        // 找鄰兵聊天：廁所情報有真有假，不然就是八卦
        const sure = Math.max(.15, Math.min(.95, .85 - g.hate * .1 + (g.karma ? .1 : 0))), lie = !chance(sure), L = clean(lie); scene('path', { k: 'talk' });
        if (!g.tip && L.length && chance(.55)) { g.tip = { i: pick(r, L), lie }; note(`鄰兵說廁所第 ${g.tip.i + 1} 間很乾淨。`); yield ask(`「我跟你說，第 ${g.tip.i + 1} 間。」`, '「很乾淨，門也鎖得起來。不要跟別人講。」他講得很大聲。', [['記住了', '']]); } else { g.hear ??= shuf(HEAR, r); const h = g.hs = (g.hs ?? -1) + 1; yield ask(h % 2 ? '「欸，跟你講一個。」' : '「你聽說了嗎？」', h < 6 ? g.hear[h] : '他想了很久。「……沒有了，今天的都講完了。」', [['真的假的', '']]); }
        yield go(2, '再聊兩句。', '', 2); }
      w.lim = null; }
    // 路上被班長攔下來。chore：不是要上廁所，只是在閒晃
    function* halt(b, chore) { wit(3); const i = yield* sgt(chore ? '「站住！很閒是不是！」' : '「站住！跑什麼跑！」', '班長站在你前面，手插著腰。', [[chore ? '「報告，沒有很閒！」' : '「報告，上廁所！」', ''], ['裝作沒聽到，繼續走', ''], ['「報告，我在練折返跑」', '']]);
      if (i === 0 && chance(chore ? .35 : .6)) { note('下課被班長攔下來，老實回答，放行。'); yield run(.25, '「快去！」', '他自己也看了一下廁所的方向。', 1); }
      else if (i === 0) { bad('下課被抓公差', .6); note('下課被班長抓去搬水。'); scene('duty', { d: '搬器材' }); yield ask('「剛好，缺一個人。」', '兩箱礦泉水，搬到中山室。「搬完就讓你下課。」下課只剩幾分鐘。', [['是，班長', '']]); yield run(2, '搬水。', '一箱二十四瓶。你開始懷念上課。', 2); }
      else if (i === 1 && chance(.45)) { g.good.push('走得比班長的聲音快'); note('裝作沒聽到班長，一路走掉。'); }
      else if (i === 1) { bad('裝聾被攔下來', .8); wit(20); note('裝作沒聽到班長，被叫回來做伏地挺身。'); yield* sgt('「耳朵也塞住了是不是！」', '「伏地挺身，十下！我看你哪裡還塞得住！」', [['是，班長！', '']]); if (w.t > me.urge) hold(-6); yield run(1, '一下！二下！', '全連都在下課，只有你在上課。', 1.6); }
      else if (chance(.5)) { g.good.push('把班長逗笑'); note('跟班長說在練折返跑，他放你過去。'); yield* sgt('班長看了一下你的腿。', '「夾成這樣還能跑，進步很多。去！」', [['謝謝班長！', '']]); }
      else { bad('折返跑被加練', .6); note('跟班長說在練折返跑，他叫你折返給他看。'); yield* sgt('「很好，折返給我看。」', '他真的拿出碼錶。', [['是……', '']]); yield run(1, '折返跑。', '廁所就在旁邊，你從它前面經過三次。', 1.6); } }
    function* jam() { g.jam = 1; scene('path', { k: 'door' }); const i = yield ask('兩個人同時卡在門口。', '隔壁連的，從另一邊跑過來。你們的肩膀剛好一樣寬。', [['吸氣，擠過去', ''], ['「你先」', '']]);
      if (i) { g.karma = 1; g.good.push('讓別連的先進廁所'); note('在廁所門口讓隔壁連的先進去。'); yield run(.25, '「學長人真好！」', '他是你同梯。', 1); } else if (chance(.5)) note('在廁所門口跟隔壁連的擠，你先擠進去。'); else { wit(5); bad('卡在廁所門口', .4); note('跟隔壁連的一起卡在廁所門口，後面的人把你們推進去。'); yield run(.5, '一、二、三，推！', '後面排隊的人，第一次這麼團結。', 1); } }
    function* leaveGun() { const y = yield ask('槍怎麼辦？', '不能帶進廁所。', [['「幫我顧一下！」', ''], ['架好就跑', '可能被抓']]); if (!y) { if (g.karma || chance(.6)) note('槍交給鄰兵顧。'); else { yield run(1.5, '求了三個人。', '', 1.6); note('求了三個人才有人幫忙顧槍。'); } } else if (chance(.3)) { yield* sgt('「這把沒人要的槍是誰的！」', `「${no}！槍可以丟著不管是不是！」`, [['是，班長！', '']]); yield run(3, '聽訓中。', '', 2.4); bad('槍沒人顧', 1.5); note('槍沒人顧，被罵三分鐘。'); } else note('槍架好就跑，沒人發現。'); }

    // ───── 廁所 ─────
    function* toilet(b) { // 回傳 true 代表今天結束（拉完）
      const t00 = w.t, left = () => b.hard - 1 - w.t, known = Array(15).fill(null); let pos = chance(.5) ? 0 : 14, dir = pos ? -1 : 1;
      const tip = g.tip, ran = g.ran; g.tip = null; g.ran = 0; g.win = b; w.place = b.name; w.lim = b.hard; // tip 是路上聽來的情報
      const look = () => { const s = w.st[pos]; known[pos] = s.dead ? 'dead' : s.shut > w.t ? 'shut' : s.m ? 'busy' : s.dirt; scene('hall', { pos, known, state: known[pos], squat: s.squat, wet: c.rain, st: w.st, ...(tip ? { tip: tip.i } : {}) }); };
      const bye = x => { w.queue = w.queue.filter(m => !m.me); me.state = 'none'; w.lim = null; note(x); return false; };
      scene('hall', { pos, known, state: null, run: 1, wet: c.rain }); yield run(ran ? .25 : .5, '用跑的！', '', 1);
      if (b.solo && b.name === '集合前' && w.t < 356 && chance(.3)) { scene('love'); const i = yield ask('最裡面那間，門縫下有四隻腳。', '有人小聲說：「退伍以後，一起去看海好不好？」另一個說：「好。」', [['放輕腳步，當作沒看到', ''], ['咳一聲', ''], ['「呼叫反甲連！」', '']]);
        if (i === 0) { g.good.push('幫鄰兵保守秘密'); note('起床前的廁所，有兩個鄰兵在約定去看海。你沒說出去。'); }
        else if (i === 1) { yield ask('門縫下少了兩隻腳。', '有人站到馬桶上了。過了三秒，傳來很小聲的：「你不要踩我的手。」', [['祝你們幸福', '']]); note('咳了一聲，害兩個鄰兵躲到馬桶上。'); }
        else { yield ask('「反甲連收到。」', '是裡面傳出來的。「我們只打戰車，不打鴛鴦。」原來其中一個就是反甲連的。', [['打擾了', '']]); g.tag.add('anti'); note('半夜呼叫反甲連，反甲連就在裡面談戀愛。'); } }
      if (c.guest && !g.guest && !b.solo && chance(.6)) { g.guest = 1; const fire = chance(.5), n = say(1 + (r() * 100 | 0)); scene('guest', { tag: fire ? '50' : '51', n: String(1 + (r() * 99 | 0)).padStart(3, '0') });
        const i = yield ask(fire ? '粉紅色識別證，火力連的。' : '橘色識別證，一連的。', `「學長好……我們那邊廁所不能用。」`, [['「你們廁所怎麼了？」', '花 30 秒'], ['沒空，繼續衝', '']]);
        if (!i) { yield run(.5, '「化糞池啦，一直出問題。」', '「上禮拜才修，又倒灌了。」', 1); for (const [j, x] of w.st.entries()) if (chance(.45)) known[j] = x.dead ? 'dead' : x.shut > w.t ? 'shut' : x.m ? 'busy' : x.dirt; g.good.push('學弟報了廁所情報'); note(`跟${fire ? '火力連' : '一連'}學弟聊天，他們的化糞池又壞了。`); yield ask('「學長，我剛找過一輪。」', '他跟你說了哪幾間能用。', [['謝啦', '']]); } else note(`在廁所遇到${fire ? '火力連' : '一連'}學弟。`); }
      if (!b.solo && !g.boss && chance(.13)) { g.boss = 1; scene('urinal'); const i = yield ask('連長站在小便斗前面。', '你們對到眼了。他的手正在忙。', [['「連長好！」', '敬禮'], ['點頭', ''], ['研究天花板', '']]);
        if (i === 0) { yield* sgt('「……你是要我轉過來回禮嗎？」', '整排小便斗的人肩膀都在抖。', [['報告，不用！', '']]); bad('在廁所跟連長敬禮', 1); wit(8); g.tag.add('salute'); note('在小便斗旁對連長大聲問好。'); } else if (i === 1) { wit(1); yield ask('連長也點了點頭。', '兩個人都後悔了。', [['快走', '']]); note('跟尿尿中的連長互相點頭。'); } else note('假裝對天花板很有興趣，避開連長。'); }
      for (;;) {
        if (w.t >= me.fade) { w.lim = null; return false; }
        if (left() <= 1) { yield ask('哨音響了。', '', [['跑回去集合', '']]); return bye('找不到能用的馬桶，跑回去集合。'); }
        look(); if (tip && tip.lie && pos === tip.i) { tip.lie = false; bad('聽信假情報', .4); note(`鄰兵說第 ${pos + 1} 間很乾淨，是假的。`); yield ask('「我說的是昨天。」', `第 ${pos + 1} 間的門一打開，你就知道被騙了。走廊那頭，有人笑著跑掉。`, [['「昨天也算？」', '']]); }
        const st = known[pos], n = w.queue.length;
        const T = st === 'dead' ? ['滿出來了。', '明天才會修。'] : st === 'shut' ? ['拉著封條。', '督導專用。'] : st === 'busy' ? ['「有人！」', `進去 ${Math.floor(w.t - w.st[pos].a)} 分鐘了。`] : [`${w.st[pos].squat ? '蹲式' : '坐式'}，${DIRT[st][0]}。`, DIRT[st][1] + (c.rain ? '地上都是污水腳印。' : '') + ((w.st[pos].squat ? 'squat' : 'sit') === c.pref ? '是你喜歡的類型。' : '')];
        const o = []; const free = typeof st === 'number'; if (free) o.push(['就這間', st > 3 ? '' : `還有 ${Math.floor(left())} 分鐘`, 'sit']);
        if (free && st > 1 && g.paper > 1) o.push(['先擦一擦再用', '30 秒，1 張紙', 'wipe']); o.push(['下一間', `30 秒${w.t - t00 > 1.4 ? `，已找 ${Math.round(w.t - t00)} 分鐘` : ''}`, 'next']); o.push([n ? `去排隊（${n} 人）` : '站著等空位', '', 'line']); o.push(['不上了，回去', '', 'quit']);
        const i = yield ask(`第 ${pos + 1} 間：${T[0]}`, T[1], o, { doors: true }), a = i >= 100 ? 'go' : o[i][2];
        if (a === 'quit') return bye('在廁所繞了一圈，決定忍住。');
        if (a === 'next' || a === 'go') { let to = a === 'go' ? i - 100 : pos + dir; if (to < 0 || to > 14) { dir = -dir; to = pos + dir; } const d = Math.abs(to - pos); pos = to; scene('hall', { pos, known, state: null, run: 1, wet: c.rain }); yield run(.5 + .25 * Math.floor(d / 4), '推門！', '', 1.1); continue; }
        if (a === 'wipe') { const s = w.st[pos], shut = s.shut; g.paper--; s.shut = Infinity; yield run(.5, '墊著紙，用力擦。', '', 1); s.shut = shut; s.dirt = Math.max(1, s.dirt - (s.dirt > 4 ? 1 : 2)); note('先幫馬桶擦了一輪。');
          if (!b.solo && !g.shoved && left() > 3 && chance(.25)) { g.shoved = 1; yield* shove(s, pos + 1, b); } continue; }
        if (a === 'sit') { const s = w.st[pos]; if (s.m || !w.usable(s)) { yield ask('被搶先一步！', '', [['喂！', '']]); continue; } w.sit(pos); }
        else { me.state = 'queue'; w.queue.push(me); scene('hall', { pos, known, state: 'line', wet: c.rain });
          const hit = yield { k: 'run', to: b.hard - 1, speed: 1.6, title: '排隊中。', text: '', until: () => me.state === 'in' || w.t >= me.fade, btns: [['不排了，自己找', '']] };
          if (me.state !== 'in') { w.queue = w.queue.filter(m => !m.me); me.state = 'none'; if (hit === 0) known.fill(null); continue; } pos = me.stall; }
        if (yield* sit(b)) { w.lim = null; return true; } w.lim = null; return false;
      }
    }
    function* shove(s, n, b) { const m = w.men.find(x => x.state === 'none') || { mess: 0 }; m.state = 'done'; s.m = m; s.a = w.t; s.free = Math.min(w.t + U(4, 8), b.hard - 1); scene('shove');
      const i = yield ask('你被推開了！', `第 ${n} 間剛擦亮，一個鄰兵從旁邊擠進去。「借過，我要出來了！」喀，門鎖了。`, [['「那是我擦的！」', ''], ['記住他的號碼', ''], ['算了，讓他', '']], { alert: '你擦好的馬桶被搶走了' });
      if (i === 0 && chance(.4)) { s.m = null; m.state = 'none'; s.free = w.t; g.good.push('搶回自己擦的馬桶'); note('擦好的馬桶被搶，又搶回來。'); yield ask('門開了。', '「……好啦，你擦的你先。」他夾著腿走掉。', [['算你有良心', '']]); }
      else if (i === 0) { wit(3); bad('擦好的馬桶被搶走', .6); note('擦好的馬桶被搶走，在門口理論。'); yield ask('「擦得很乾淨，謝謝！」', '門裡面傳來很大一聲。看來是真的急。', [['……不客氣', '']]); }
      else if (i === 1) { g.paper += 2; note('擦好的馬桶被搶走，拿到兩張衛生紙當賠償。'); yield ask('你唸出他的學號。', '門縫下慢慢推出兩張衛生紙。「弟兄，這件事到這裡就好。」', [['成交', '']]); }
      else { g.karma = 1; g.good.push('幫陌生人擦馬桶'); note('擦好的馬桶讓給很急的鄰兵。'); } }
    function* sit(b) {
      const s = w.st[me.stall]; g.dirt = s.dirt; g.uSit = u(); if (!b.bush) note(b.vip ? `坐進${b.name}。` : `進了第 ${me.stall + 1} 間（${s.squat ? '蹲式' : '坐式'}，${DIRT[s.dirt][0]}）。`);
      if (s.dirt > 2) bad(s.dirt > 3 ? DIRT[s.dirt][0] + '還硬上' : '馬桶沒沖', s.dirt / 2); if (s.dirt > 3 && chance((s.dirt - 3) * .25)) { g.clean -= 15; bad('迷彩褲沾到了', 1); note('褲子好像沾到了什麼。'); }
      g.squat = s.squat; if (!b.bush && (s.squat ? 'squat' : 'sit') === c.pref) { if (!g.bonus) g.good.push(`用到喜歡的${s.squat ? '蹲式' : '坐式'}馬桶`); g.bonus = 5; } else g.bonus = 0;
      if (g.runny) me.dur = Math.max(3, me.dur * .6); if (me.start == null) me.start = w.t;
      if (!b.vip && !g.knot && chance(.11)) { g.knot = 1; me.pause = 1; scene('stall', { squat: s.squat, x: 'knot' }); const i = yield ask('褲頭的繩子打成死結了。', '早上綁太緊。你越急，它越緊。', [['慢慢解', ''], ['直接扯', '']]);
        if (i) { g.rip = 1; yield run(.25, '「嘶——」', '很清脆。隔壁安靜了一秒，然後笑出來。', 1); wit(2); note('把褲頭整個扯開。'); } else { yield run(1.25, '解繩子。', '這輩子沒有這麼專心過。', 1.4); note('在馬桶前解了一分多鐘的死結。'); } me.pause = 0; }
      let q0; const inc = b.bush ? bushEvents() : stallEvents(b), whistle = b.hard - 1, sc = b.bush ? { type: 'wild', v: g.spot } : { type: 'stall', squat: s.squat, wet: c.rain && !b.vip, dirt: s.dirt, vip: b.vip }; g.kk = 0; const B = feel(kind()); let bi = 0, seen = -1, tip = ''; me.strain = me.pushed = 0; me.loud = false; g.neat = 0; g.drop = []; g.sits = (g.sits || 0) + 1;
      const POSE = s.squat ? ['蹲穩', '身體前傾', '抱住膝蓋'] : ['坐正', '身體前傾', '踮腳尖'], best = 1 + (r() * 2 | 0); let ps = 0; me.pm = 1; me.hit = me.miss = 0; me.wp = pick(r, g.kk > 5 ? [2.25, 2.5] : [2.75, 3.25, 3.75]); me.w0 = w.t + 1.25;
      for (;;) {
        w.scene = sc; const next = inc.length ? inc[0].t : Infinity, fin = w.t + (me.dur - me.prog) / me.pm; while (B[bi + 1] && me.prog >= B[bi + 1].at * me.dur) bi++;
        const now = B[bi], goal = B[bi + 1] ? B[bi + 1].at : 1; if (now.ask && !now.asked) { now.asked = 1; yield* now.ask(); if (now.stop) break; continue; } 
        if (me.prog >= me.dur) break; if (next <= w.t) { yield* inc.shift().f(); continue; } const fresh = seen !== bi; seen = bi; if (fresh) { tip = ''; if (now.n) g.drop.push(...now.n); } // 確定會顯示這一拍，才算掉下來
        const hit = yield { k: 'run', to: Math.max(w.t + DT, Math.min(next, fin, g.whistle ? g.kick || Infinity : !g.push && w.t < whistle - 3 ? whistle - 3 : whistle)), until: () => me.prog >= goal * me.dur || me.strain >= 1, speed: .8, title: now.t, text: tip || now.x, push: 1, pose: POSE[ps], pop: fresh ? now.pop : '', sfx: fresh ? now.sfx : '', drop: fresh && now.n ? now.n.length : 0, btns: [['提早收工', ''], ['用力！', ''], ['換姿勢', '']] };
        if (hit === 0) break; if (me.prog >= me.dur) break;
        if (hit === 2) { ps = (ps + 1) % 3; me.pm = !ps ? 1 : ps === best ? 1.35 : .85; tip = POSE[ps] + '。' + (!ps ? '回到原點，重新開始。' : ps === best ? '……欸？這個角度，通了。' : '好像更卡了。'); if (ps === best && !g.pose) { g.pose = 1; note('在馬桶上找到最順的角度。'); } continue; }
        if (hit === 1) { me.prog += 1; me.pushed += 2; } // 測試機器人用；介面是按住，不會走這裡
        if (me.strain >= 1) { me.strain = .2; me.loud = false; g.strain = 1; bad('用力過猛', .8); note('用力過猛，眼冒金星。'); yield ask('眼前一片金星。', '你忘記呼吸了。屁股有一點燙。', [['喘口氣', '']]); continue; }
        if (me.pushed > 1.5 && !g.loud) { g.loud = 1; if (!b.solo) { wit(3); if (chance(.6)) { me.loud = false; q0 = yield ask(pick(r, ['隔壁停下來了。', '外面有人鼓掌。', '「哇靠。」']), pick(r, ['「弟兄，你還好嗎？」', '「這誰啊？這個火力可以去火力連。」', '「班長，靶場是不是在樓上？」']), [['裝死', ''], ['「報告，一切正常！」', '']]); if (q0 === 1) { wit(5); g.tag.add('loud'); } } } }
        if (!g.push && w.t >= whistle - 3 && w.t < whistle && me.dur - me.prog > whistle - w.t) { g.push = 1; const i = yield ask('時間不夠了！', `剩 ${Math.max(1, Math.round(whistle - w.t))} 分鐘，還沒拉完。`, [['用力擠', '比較快，不舒服'], ['順其自然', '']]); if (!i) { me.prog += (me.dur - me.prog) * .45; g.strain = 1; note('時間不夠，用力擠。'); } continue; }
        if (w.t >= whistle && !g.whistle) { g.whistle = 1; if (chance(.4)) { g.caught = 1; yield* sgt('「裡面的！三秒鐘給我出來！」', '班長就站在門外。', [['夾斷！', `停在 ${Math.floor(me.prog / me.dur * 100)}%`]]); g.forced = 1; break; }
          const i = yield ask('哨音響了！', '「連集合場集合，動作快！」', [['夾斷！', `目前 ${Math.floor(me.prog / me.dur * 100)}%`], ['豁出去，拉完', '會遲到']]); if (!i) { g.forced = 1; break; } g.kick = w.t + U(1.5, 3.5); continue; }
        if (g.kick && w.t >= g.kick) { g.caught = 1; yield* sgt('砰！門被踹了一腳。', `「${no}！全連在等你！現在、立刻、馬上！」`, [['夾斷！', `停在 ${Math.floor(me.prog / me.dur * 100)}%`]]); g.forced = 1; break; }
        if (inc.length && w.t >= inc[0].t) yield* inc.shift().f();
      }
      me.loud = false; if (me.hit > 5 && me.hit > me.miss * 4) { g.tag.add('beat'); if (!g.good.includes('跟上腸子的節奏')) { g.good.push('跟上腸子的節奏'); note('每一下都用在對的時候，腸子很滿意。'); } } const p = Math.min(1, me.prog / me.dur); if (g.forced && p < 1) { bad('被迫夾斷', 2); note(`夾斷，停在 ${Math.floor(p * 100)}%。`); } else note(p < 1 ? `拉到 ${Math.floor(p * 100)}% 就收工。` : '拉完了。'); g.kick = 0;
      if (p < .5) { g.paper = Math.max(0, g.paper - 1); yield run(.5, '隨便擦一下就出來。', '等一下還得再來。', 1); me.dur = Math.max(4, me.dur - me.prog + 1.5); me.base = Math.round(me.dur); me.prog = 0; g.whistle = 0; g.push = 0; g.forced = 0; bad('拉到一半被迫收工', 1); w.out(); yield* back(b); return false; }
      // 沒拉乾淨，可是出不來了：先擦先走，下半場之後再來。一天最多一次，太晚就不會有
      if (!g.half && !g.runny && !b.hosp && !b.bush && !/甘油/.test(b.name) && w.t < 1020 && chance(p < .92 ? .85 : .42)) {
        const part = p < .92 ? p : U(.5, .7); me.prog = part * me.dur; let more = 1; if (g.forced) yield ask('夾斷了，裡面還有。', '你站起來的時候，它很清楚地動了一下。', [['先擦，先走', '']]);
        else { scene('stall', { squat: s.squat, dirt: s.dirt, vip: b.vip }); const i = yield ask('還有。可是出不來了。', pick(r, ['你知道它在裡面，它也知道你知道。門從裡面鎖上了。', '前面那位先走了，後面那位說他再想想。', '肚子只空了一半，另一半在裝睡。']), [['再擠擠看', '2 分鐘'], ['算了，等它想通', '']]);
          if (!i) { me.pause = 1; yield run(2, '嗯——', '只有青筋出來。', 1.4); me.pause = 0; if (chance(.3)) { more = 0; g.drop.push('b'); g.good.push('硬是擠出後半段'); yield { ...ask('出來了！', '它嘆了一口氣，還是走了。', [['慢走', '']]), pop: plop(), sfx: 'plop', drop: 1 }; note('後半段卡著不走，硬是擠出來了。'); } else { bad('擠不出後半段', .4); g.strain = 1; note('後半段怎麼擠都不出來。'); yield ask('沒有用。', '它不走，你也不能一直坐在這裡。', [['改天再談', '']]); } } }
        if (more) { g.part = part; g.half = 1; yield* after(true); return false; } }
      g.part = p; yield* after(); return true;
    }
    // 拉的感覺：依今天的屎型排出一串「節拍」。at 是進度，t/x 是當下的感受，pop 是畫面上的狀聲字
    function feel(k) {
      const A = [], beat = (at, t, x, pop = '', sfx = '', n = '') => A.push({ at, t, x, pop, sfx, n }) /* n 是掉下來的東西，一個字母一塊：s 小顆、b 一條、x 特大。成果圖照這個畫，數量一定要跟文字、音效一致 */, P = a => pick(r, a), quest = (at, ask) => { const o = { at, t: '……', x: '', pop: '', sfx: '', ask: () => ask(o) }; A.push(o); };
      const open = k > 5 ? 'burst' : P(k < 3 ? ['pebble', 'pebble', 'gas', 'shy'] : ['gas', 'gas', 'shy', 'door', 'pebble']);
      if (open === 'burst') { beat(0, P(['開閘了。', '還沒坐穩。']), P(['你沒有出力，是它自己走的。', '褲子才拉到一半，它就到了。']), '嘩——', 'burst', 'b'); beat(.2, '肚子一陣一陣。', '你抓著膝蓋，額頭冒汗。'); }
      if (open === 'gas') { beat(0, P(['噗——', '噗、噗、噗。']), P(['先來的是屁。', '前導車先過，主力還在後面。', '很長的一聲，有轉音。']), '噗', 'fart'); beat(.15, P(['來了。', '開始下降。']), '肚子裡有東西在轉彎。'); }
      if (open === 'pebble') { k < 3 ? beat(0, '咚。咚咚。', P(['掉了三顆，然後就沒了。', '三顆，像在倒彈珠。']), '咚咚咚', 'plop', 'sss') : beat(0, '咚。咚。', '先掉兩顆小的，算是探路。', '咚咚', 'plop', 'ss'); beat(.15, P(['沒了？', '安靜了。']), '你低頭看了一眼。就這樣？'); }
      if (open === 'shy') { beat(0, P(['沒動靜。', '它縮回去了。']), P(['剛剛明明很急的。', '一坐下來就不想出來，跟你收假的時候一樣。'])); beat(.18, '有了。', '不要出聲，不要嚇到它。', '……'); }
      if (open === 'door') { beat(0, '卡在門口。', '它到了，但是還在考慮。'); beat(.2, '探頭了。', '涼涼的，有風。'); }
      if (k > 5) { beat(.42, P(['第二波。', '還有！']), P(['你以為結束了，它沒有。', '這次是帶氣的。']), '噗嘩', 'burst', 'b'); beat(.68, '腿軟。', '你開始回想今天吃過的每一樣東西。'); }
      else if (k <= 3 && chance(.45)) quest(.38, stuckBeat); else if (k < 3) { beat(.35, '又一顆。', '每一顆都要重新談條件。', '咚', 'plop', 's'); beat(.6, '好硬。', '你的表情，現在絕對不能被看到。'); }
      else if (k === 5) { beat(.35, '一坨。停。又一坨。', '兩坨，有自己的節奏。', '啪啪', 'plop', 'bb'); beat(.62, '很軟，很好講話。', '不用出力，它懂。'); }
      else { beat(.35, P(['出來了。', '很順。']), P(['很長，還沒斷，你不敢動。', '一路到底，沒有停頓。', '你閉上眼睛，聽見小鳥在叫。'])); if (chance(.5)) beat(.6, '斷了。', '前半截先走了，後半截還在。', plop(), 'plop', 'b'); }
      if (chance(.35)) { if (k < 6) beat(.8, plop() + '。', P(g.wild ? ['這條落地了。', '草晃了一下。'] : ['這條下去了。', '水面很快就平靜了。']), plop(), 'plop', 'b'); quest(.88, tailBeat); } else if (k > 2 && k < 6 && chance(.7)) quest(.86, cutBeat); else beat(.86, P(['最後一截。', '收尾。']), P(['肚子突然空了一塊。', '屁股自己關門了。', '整個人往上浮了一公分。']), k > 5 ? '' : '咚', k > 5 ? '' : 'plop', k > 5 ? '' : 'b');
      return A;
    }
    function* stuckBeat() { const i = yield ask('卡住了。', '一半在外面，一半在裡面。', [['深呼吸，放鬆', ''], ['硬推', ''], ['前後搖一搖', '']]);
      if (i === 0) { me.pause = 1; yield run(.75, '吸——吐——', '想像自己是一條河。', .5); me.pause = 0; me.prog += .8; note('卡住，深呼吸之後順利通過。'); }
      else if (i === 1) { me.prog += 1.5; if (chance(.4)) { g.strain = 1; bad('硬推推到屁股痛', .8); yield ask('過了。', '但是你聽到了一個不該有的聲音。', [['應該沒事', '']]); } note('卡住，硬推過去。'); }
      else if (chance(.6)) { me.prog += 1; g.tag.add('row'); g.good.push('搖一搖就通了'); yield ask('通了！', '身體前傾三十五度，原來是真的。', [['學到了', '']]); note('卡住，前後搖一搖就通了。'); }
      else { wit(1); g.tag.add('row'); yield ask('隔壁：「你在划船喔？」', '你停下來，它也停下來。', [['……', '']]); note('在馬桶上搖到被隔壁問是不是在划船。'); } }
    // 收尾：指針在 -5 到 5 之間來回，停在中間才夾得乾淨
    function* cutBeat(o) { const s = chance(.5) ? 1 : -1, A = { p: [5, 3, 1, -1, -3, -5, -3, -1, 1, 3, 5].map(x => [x * s, 0]), t: w.t, k: 'cut' }; me.pause = 1; me.loud = false; o.t = '收尾。';
      const a = yield run(2.5, '最後一截，抓好時機。', '指針走到中間，就收。', 1, { tap: 0, aim: A, btns: [['收！', '']] }); me.pause = 0; const x = a === 0 ? off(A) : 9;
      g.drop.push('b'); if (x <= 1) { g.neat = 1; g.good.push('收得乾淨俐落'); yield { ...ask('啵。', '斷面非常平整，可以拿去當教材。', [['漂亮', '']]), pop: '啵', sfx: 'plop', drop: 1 }; note('最後一截收得乾淨俐落。'); }
      else if (x <= 2) yield { ...ask('差不多。', '有斷，但是藕斷絲連。', [['可以接受', '']]), pop: plop(), sfx: 'plop', drop: 1 };
      else { g.clean -= 8; bad('收尾拖泥帶水', .3); yield { ...ask(a === 0 ? '太急了。' : '你沒有收，它自己決定了。', '等一下要多擦兩張。', [['唉', '']]), pop: plop(), sfx: 'plop', drop: 1 }; note('最後一截收得拖泥帶水。'); } }
    // 準星離中心多遠。畫面會在兩格之間補間，所以取兩格的中點
    const off = A => { const i = Math.min(A.p.length - 2, Math.max(0, Math.round((w.t - A.t) / DT))), [a, b] = [A.p[i], A.p[i + 1]]; return Math.hypot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); };
    function* tailBeat(o) { const i = yield ask('感覺還有。', '又感覺沒有。', [['再等一下', ''], ['相信自己，收工', '']]);
      if (i === 0) { me.pause = 1; yield run(.75, '等。', '你跟你的肚子互相聽對方講話。', .6); me.pause = 0; if (chance(.55)) { g.food += 35; g.drop.push('x'); yield { ...ask('真的還有！', '最大的一條，藏在最後面。', [['好險', '']]), pop: plop(), sfx: 'plop', drop: 1 }; note('感覺還有，結果真的還有。'); } else { yield { ...ask('是屁。', '很有誠意，但就是屁。', [['好吧', '']]), pop: '噗', sfx: 'fart' }; note('感覺還有，結果是屁。'); } }
      else { o.stop = 1; me.prog = Math.max(me.prog, me.dur * .97); if (chance(.4)) { g.clean -= 12; bad('收工太早', .6); note('覺得沒了就起來，走兩步發現還有。'); } else note('相信自己，乾脆收工。'); } }
    function stallEvents(b) {
      const A = [], q = []; const add = (p, f) => { if (chance(p)) A.push(f); };
      const PRANK = [
        function* () { scene('peek'); const i = yield ask('有一顆頭伸過隔板。', '「在幹嘛？」', [['拿拖鞋丟他', ''], ['瞪回去', ''], ['「幫我拿衛生紙」', '']]);
          if (i === 0) { if (chance(.6)) { note('用拖鞋擊退偷看的鄰兵。'); g.good.push('拖鞋命中'); } else { note('拖鞋丟過去，沒有回來。'); bad('少一隻拖鞋', 1); } } else if (i === 1) { note('和偷看的鄰兵對視十秒。'); bad('被看光', 1.5); } else if (chance(.6)) { g.paper += 2; note('偷看的鄰兵給了兩張衛生紙。'); } else { note('鄰兵笑著跑走了。'); bad('被看光', 1); } },
        function* () { scene('dark'); yield ask('燈突然關了。', '「管制水電喔～」', [['「誰關的啦！」', '']]); bad('摸黑拉屎', 1); note('被關燈。'); },
        function* () { at('splash'); yield ask('一瓢水從天而降。', '「幫你沖水啦！」', [['喂！', '']]); g.clean += 4; g.smell++; bad('被潑水', 1.2); note('被鄰兵從上面潑水。'); },
        function* () { at('who'); const i = yield ask('「裡面的！幾連幾號！」', '聲音好像有點年輕。', [[`「報告！${no}！」`, ''], ['「你誰啊？」', '']]); if (!i) { bad('被假班長騙', 1); note('坐著對鄰兵喊了「報告」。'); } else if (chance(.8)) { g.good.push('識破假班長'); note('識破鄰兵假扮班長。'); } else { yield* sgt('是真的班長。', '「我是誰？你出來看看我是誰。」', [['班長好……', '']]); bad('嗆到真班長', 2); note('嗆到真的班長。'); } },
        function* () { at('broom'); yield ask('掃把卡住了門。', '外面有人憋笑，憋得不是很成功。', [['用身體撞', '']]); me.pause = 1; const n = yield* mash('撞門！', '坐著也能撞，靠的是信念。', '撞！', 15, 1, () => at('broom')); me.pause = 0; if (n > 14) { g.good.push('撞開被卡住的門'); note('門被掃把卡住，你坐著把它撞開。'); yield ask('啪。掃把斷了。', '外面傳來一聲「靠」，然後是跑步聲。', [['繼續拉', '']]); } else { g.stuck = 1; bad('被卡在廁所', 1); note('門被掃把卡住。'); } },
        function* () { at('survey'); const i = yield ask('門縫塞進一張紙條。', '上面寫：「拉屎順利嗎？□順利 □不順利」', [['打勾，塞回去', ''], ['拿來當衛生紙', '多一張']]); if (i) { g.paper++; note('把鄰兵的紙條留下來備用。'); } else { g.good.push('填了拉屎問卷'); note('填完拉屎問卷，塞回門縫。'); } },
        function* () { at('dub'); yield ask('隔壁開始配音。', '「用力！看到頭了！」', [['「不要鬧啦！」', '']]); me.prog = Math.max(0, me.prog - .7); bad('被配音笑場', .7); note('被鄰兵配音，笑到縮回去。'); }];
      if (!b.solo) add(annoyed(.2), pick(r, PRANK));
      if (!b.solo) add(.22, function* () { at('stink'); const i = yield ask('隔壁的味道飄過來了。', pick(r, ['眼睛都睜不開。', '像放了三天的廚餘。', '外面有人喊：「靠，誰死在裡面？」']), [['閉氣加速', ''], ['「弟兄你吃什麼啊？」', '']]); g.smell++; if (!i) { me.prog += .7; note('隔壁太臭，閉氣加速。'); } else { note('問了隔壁吃什麼。他說豬腳。'); } bad('隔壁太臭', .8); });
      if (!b.solo) add(.16, function* () { at('hand'); const i = yield ask('隔板下面伸進來一隻手。', `「弟兄，有沒有衛生紙？」你有 ${g.paper} 張。`, [['給他一張', ''], ['裝作沒看到', '']]); if (!i && g.paper) { g.paper--; g.karma = 1; note('分給隔壁一張衛生紙。'); } else note('隔壁的手慢慢縮了回去。'); });
      if (!b.vip) add(.1, function* () { at('roach', { p: 2 }); const i = yield ask('一隻蟑螂爬上你的軍靴。', '牠停下來，看了你一眼。', [['跟牠拚了', ''], ['不動', '']]); if (i) { note('和蟑螂和平共處。'); return; } if (yield* swat('roach', '打蟑螂！', '牠會跑。看到就點。')) { g.good.push('坐著打到蟑螂'); note('坐在馬桶上，用拖鞋打到一隻蟑螂。'); } else { me.prog = Math.max(0, me.prog - 1); bad('被蟑螂嚇到縮回去', 1); note('蟑螂沒打到，還飛起來，嚇得你縮了回去。'); yield ask('牠飛起來了。', '沒有人跟你說過牠會飛。', [['啊——！', '']]); } });
      if (!b.vip) add(.12, function* () { at('mosq', { p: 1 }); if (yield* swat('mosq', '有蚊子。', '嗡——。看到就點。')) { g.good.push('空手打蚊子'); note('坐在馬桶上，空手打死一隻蚊子。'); return; } yield ask('大腿被蚊子叮了。', '牠吃飽了，飛得很慢，你還是打不到。', [['忍', '']]); bad('屁股被蚊子叮', .6); note('屁股被蚊子叮了一包。'); });
      if (armed() && !b.vip) add(.06, function* () { at('belt'); const i = yield ask('S腰帶滑下去了。', '掉進馬桶了，水壺還掛在上面。', [['伸手撈', ''], ['找東西勾起來', ''], ['當作沒看到', '']]);
        if (i === 0) { g.clean -= 20; bad('徒手撈S腰帶', 1.8); note('徒手從馬桶撈起S腰帶。'); } else if (i === 1) { me.pause = 1; const ok = yield* timing('用通馬桶的棍子勾。', '指針到中間，就往上提。', '提！'); me.pause = 0; if (ok) { g.good.push('一次勾起S腰帶'); note('S腰帶掉進馬桶，一次就勾起來。'); } else { bad('S腰帶掉進馬桶', 1); note('S腰帶掉進馬桶，勾了好幾次才起來。'); } } else { yield* sgt('「你的S腰帶呢？」', `「${no}，你把國家的財產沖掉了？」`, [['報告，是……', '']]); bad('S腰帶掉進馬桶不敢撿', 2); note('S腰帶留在馬桶裡，被班長問到說不出話。'); } });
      if (!b.solo) add(.26, function* () { at('mute'); const i = yield ask('隔壁沒有聲音了。', '他在等你先出聲。你也在等他。整間廁所安靜得像在考學科。', [['咳嗽掩護', ''], ['等有人沖水', ''], ['不管了', '']]);
        if (i === 0) { const ok = chance(.5); yield ask(ok ? '「咳！咳咳！」' : '咳完了，聲音才出來。', ok ? '時機抓得很準。隔壁也開始咳嗽，你們有了默契。' : '時間差大約半秒，全廁所都聽得很清楚。', [[ok ? '合作愉快' : '……', '']]); if (ok) g.good.push('用咳嗽完美掩護'); else { wit(7); g.tag.add('cough'); } note(ok ? '用咳嗽蓋過聲音，隔壁也跟著咳。' : '咳嗽掩護失敗，慢了半秒。'); }
        else if (i === 1) { me.pause = 1; yield run(1, '等。', '沒有人沖水。大家都在等別人沖水。', 1.3); me.pause = 0; note('全廁所僵持了一分鐘，沒有人敢先出聲。'); }
        else { wit(7); me.prog += .8; g.tag.add('loud'); yield ask('聲音在瓷磚之間來回了三次。', '遠方傳來一句：「讚喔。」', [['謝謝', '']]); note('不裝了，全廁所都聽到了。'); } });
      if (!b.solo) add(.09, function* () { const i = yield ask('隔壁傳來奇怪的聲音。', '「啵滋、啵滋……啊～」', [['裝作沒聽到', ''], ['「兄弟，我懂你。」', ''], ['開始咳嗽（我以火力掩護你）', ''], ['「清槍開始！清槍蹲下！」', '']]);
        if (i === 0) { yield ask('聲音停了。', '你鬆一口氣。然後它又開始了。', [['看著門板', '']]); bad('不得不聽', .3); note('隔壁有怪聲，你假裝自己不在。'); }
        else if (i === 1) { g.karma = 1; g.good.push('懂得弟兄的苦'); yield ask('隔壁安靜了三秒。', '「……謝謝弟兄。」你們這輩子不會再提這件事。', [['不客氣', '']]); note('對隔壁說「兄弟，我懂你」。'); }
        else if (i === 2) { g.karma = 1; g.paper++; me.prog += .4; wit(2); yield ask('你咳得像要被送醫。', '火力掩護成功。隔板下面慢慢遞來一張衛生紙，上面寫「謝」。', [['收下', '多一張']]); note('用咳嗽掩護隔壁，賺到一張衛生紙。'); }
        else { g.grudge = 1; g.tag.add('clear'); g.good.push('逗笑整間廁所'); wit(30); me.prog += .4; at('clear'); yield ask('整間廁所爆笑。', '有人接「蹲下好！」有人笑到撞門。只有隔壁沒笑。他從門縫看清楚了你的靴子。', [['「好！」', '']]); note('在廁所大喊「清槍蹲下」，隔壁記住了你的靴子。'); } });
      if (!b.vip) add(.09, function* () { at('noodle'); const i = yield ask('隔壁傳來吃泡麵的聲音。', '吸得很大口。還有喝湯。', [['「弟兄，什麼口味？」', ''], ['當作沒聽到', '']]); if (!i) { yield ask('「……牛肉。」', '「要喝湯嗎？」一個鋼杯從隔板下面推過來。', [['心領了', '']]); g.good.push('馬桶上的邀約'); note('隔壁在吃泡麵，還問你要不要喝湯。'); } else note('隔壁有人在廁所吃泡麵。'); });
      if (!b.vip) add(.14, function* () { const Q = pick(r, [['門板上有人寫：「拉得出來的請打勾」', '下面有三十七個叉，兩個勾。', ['補一個勾', '補一個叉']], ['門板上寫：「學長，我撐不下去了」', '底下另一種筆跡：「你是指當兵還是大便」', ['寫「都是」', '畫一坨']], ['門板上有一張計分表', '「本間最長紀錄：四十二分鐘，三連某兵。」', ['肅然起敬', '簽上自己的號碼']]]); const i = yield ask(Q[0], Q[1], Q[2].map(x => [x, ''])); g.graf = Q[2][i]; note(`在門板上${/^(補|寫|畫|簽)/.test(Q[2][i]) ? Q[2][i] : '看到前輩的紀錄，' + Q[2][i]}。`); if (/簽/.test(Q[2][i])) { wit(40); g.tag.add('sign'); } });
      if (b.name === '集合前' && b.solo) add(.5, function* () { at('boots'); yield ask('走廊有皮靴聲，很慢，停在你門口。', '「還沒睡啊？」「報告，拉屎。」「喔。」腳步聲走遠了，讓人很安心。', [['原來安官也睡不著', '']]); g.ghost = 1; g.good.push('有安官陪拉'); note('半夜有個安官來關心你。'); });
      if (!b.vip) add(.18, function* () { const k = r() * CARD.length | 0, C = CARD[k]; scene('stall', { squat: w.st[me.stall].squat, card: k }); const i = yield ask(`門後貼著小卡：${C[0]}`, C[1], C[2].map(x => [x, ''])); me.prog += .4; if (k === 3 && !i) g.karma = 1; note(`蹲著把「${C[0]}」宣導小卡看完。`); });
      if (g.pon && !b.vip) add(.5, function* () { at('coat'); const i = yield ask('小飛俠的下擺拖到地上了。', '地板是濕的，但不確定是哪一種濕。', [['整件掀到頭上', ''], ['塞進褲腰', '']]); if (i) { g.clean -= 10; bad('雨衣吸到地板水', .8); note('雨衣塞褲腰，濕濕涼涼的。'); } else note('把雨衣掀到頭上拉，像在拍證件照。'); });
      const sq = w.st[me.stall].squat;
      if (sq) add(c.pref === 'sit' ? .4 : .15, function* () { at('numb'); const i = yield ask('腳麻了。', '', [['扶著牆撐住', ''], ['換腳重心', '有點危險']]); if (i && chance(.3)) { g.clean -= 15; bad('差點坐下去', 1.5); note('腳麻重心不穩，沾到一點。'); } else { note('蹲到腳麻。'); bad('蹲到腳麻', .5); } });
      else add(.12, function* () { g.drop.push('b'); at('up'); yield { ...ask('噗通。', '水花彈到屁股。', [['……', '']]), pop: plop(), sfx: 'plop', drop: 1 }; g.clean -= 8; bad('水花反彈', .7); });
      if (!b.solo) add(.09, function* () { yield* sgt('門把一直轉，然後開了。', '是輔導長。「……有便秘嗎？有事跟我說，不要打一九八五。」', [['報告，沒有', '']]); bad('跟輔導長對看', 1.2); note('門鎖壞了，跟輔導長對看。'); });
      if (!b.solo) add(.08, function* () { at('sing'); yield ask('隔壁開始唱〈夜襲〉。', '', [['跟著哼', '']]); me.prog += 1; g.good.push('廁所大合唱'); note('廁所大合唱。'); });
      if (b.solo && !b.vip) add(.3, function* () { at('knock'); const i = yield ask('叩、叩、叩。', '門外沒有腳步聲。', [['敲回去', ''], ['「……有人喔」', '']]); note(i ? '對門外說有人，沒有回應。' : '敲回去之後，隔壁那間也敲了。'); bad('不太對勁的敲門聲', .8); me.prog += .5; });
      shuf(A, r).slice(0, 2).forEach((f, i) => q.push({ t: w.t + Math.max(1, me.dur * (.25 + i * .3 + r() * .15)), f }));
      if (!b.solo) for (const m of [7, 11]) q.push({ t: w.t + m, f: function* () { if (!w.queue.length && !chance(.35)) return; at('bang'); const i = yield ask('砰砰砰！有人在敲門。', pick(r, KNOCK), [['「快了快了！」', ''], ['裝死不出聲', '']]); note('拉太久，被門外的人罵。'); bad('被排隊的人罵', i ? 1.2 : .8); if (i && chance(.3)) { yield ask('一捲溼衛生紙從上面飛進來。', '正中鋼盔。', [['好，我出去', '']]); g.clean -= 6; } } });
      return q.sort((a, b) => a.t - b.t);
    }

    // ───── 拉完之後：成果 → 擦 → 沖 → 洗手 → 歸隊 ─────
    function kind() { if (g.kk) return g.kk; const over = g.uSit ?? u(); let k = g.runny ? (chance(.5) ? 7 : 6) : g.soft ? 5 : over < .35 ? 4 : over < .8 ? 3 : over < 1 ? 2 : 1; if (g.hard && k > 1 && k < 5) k--; if (days >= 4 && !g.soft && k > 1 && k < 5) k--; if (k === 7) g.k7 = 1; if (g.soft2 && k < 4) k++; if (g.color === '紫紅' && k < 5) k++; return g.kk = k; }
    function stool() {
      const k = kind(), over = g.uSit ?? u();
      const N = { 1: ['一粒一粒', '又乾又硬'], 2: ['結塊條狀', '表面凹凸'], 3: ['有裂紋的條狀', '偏乾'], 4: ['完美香蕉', '光滑'], 5: ['軟塊', '一坨一坨'], 6: ['糊狀', '稀爛'], 7: ['水狀', '全是水'] }[k];
      const col = g.color || (over >= .8 ? '深褐' : k > 5 ? '黃褐' : '標準棕'), gm = Math.round((110 + me.dur * 9 + g.food + Math.min(60, (w.t - me.urge) / 4)) * (g.part ?? 1) * (g.half > 1 ? .5 : 1) / 5) * 5 + (g.half > 1 ? g.first.S.g : 0); // 下半場算合計
      return { k, shape: N[0], feel: N[1], col, g: gm, half: g.half === 1 ? 1 : 0, p: (g.half > 1 ? g.first.S.p : '') + (g.drop || []).join(''), size: gm < 130 ? '意思意思' : gm < 200 ? '正常發揮' : gm < 270 ? '豐收' : '驚動全連' };
    }
    function* after(half) {
      // 夾斷，或拉到最後還沒聽到聲音的，起身那一下補掉一塊
      let last = 0; if (g.forced || !g.drop.some(x => x !== 's') && (kind() > 2 || !g.drop.length)) { g.drop.push('b'); last = 1; }
      const b = g.win, S = g.stool = stool(), wild = g.wild, late = () => w.t > b.hard - 1; let first = true;
      if (wild) w.place = '草叢'; scene('bowl', { s: S, wild }); yield ask(half ? '上半場成果' : '今日成果', '', [['擦屁股', `衛生紙剩 ${g.paper} 張`]], { stool: S, ...(last ? { pop: plop(), sfx: 'plop', drop: 1 } : {}) }); if (g.shot && !wild) { g.shot = 0; g.tag.add('shot'); g.good.push('BB 彈完成任務'); yield { ...ask('馬桶裡「叮」一聲。', '那顆 BB 彈今天走完了全程，彈著點非常集中。', [['射擊完畢', '']]), pop: '叮', sfx: 'plop' }; note('早上吞的 BB 彈，準確命中馬桶。'); }
      let dirty = Math.min(100, (S.k > 5 ? 100 : S.k === 5 ? 85 : S.k === 4 ? 45 : S.k === 3 ? 55 : 65) + ((g.part ?? 1) < 1 ? 20 : 0)), wipes = 0, mat = ''; if (g.neat) dirty = Math.max(20, dirty - 25); g.src ??= !wild && !b.solo && chance(g.paper < 3 ? .5 : .25) ? 'n' : chance(g.paper < 3 ? .4 : .18) ? 'p' : ''; const nb = g.src === 'n' && !wild && !b.solo || g.src === 'p'; // 數獨不是鄰兵塞的，就是口袋裡的，一天只會有一種
      g.hemo = g.hemo || chance(.05 + (S.k < 3 ? .2 : S.k === 3 ? .06 : 0) + (g.strain ? .15 : 0) + (me.dur > 12 ? .04 : 0)); if (g.stuck) { yield run(1, '門還卡著，用力撞。', '', 1.4); g.stuck = 0; }
      while (true) {
        scene('paper', { d: first ? null : dirty, m: mat, hemo: g.hemo && !first, wild }); const o = [];
        if (g.paper > 0) o.push([first ? '擦第一張' : '再擦一張', `剩 ${g.paper} 張`, 'p']); else { if (!wild && (g.asks || 0) < 3) o.push(['「有人有衛生紙嗎？」', '', 'b']); if (!g.diary && !g.nobook) o.push(['撕成功本', '很刮', 'd']); if (!g.sock) o.push(['犧牲一隻襪子', '', 's']); }
        if (wild && !g.leaf && dirty >= 12) o.push(['摘一片大葉子', '', 'l']); if (nb && !g.sudo && dirty >= 12) o.push([g.src === 'p' ? '口袋裡寫到一半的數獨' : '鄰兵撕給我寫到一半的數獨', '', 'u']); if (!first && dirty < 12 && g.paper > 0 && !g.poke) o.push(['用手指把衛生紙塞進去多擦一下', `剩 ${g.paper} 張`, 'f']);
        if (!first || !g.paper) o.push(['穿褲子', first ? '不擦了' : '', 'x']);
        const i = yield ask(first ? (g.paper ? '開始善後。' : '衛生紙用完了。') : g.paper || dirty < 12 ? (dirty < 12 ? mat ? `屁股乾淨了，${{ sudoku: '數獨', book: '成功本', sock: '襪子', leaf: '葉子' }[mat]}沒有。` : '白的，收工。' : dirty < 35 ? '還有一點點。' : '還很多。') : '沒紙了，而且還沒乾淨。', late() ? '哨音已經響了。' : '', o), a = o[i][2];
        if (a === 'x') break;
        if (a === 'f') { g.poke = 1; g.paper--; g.used++; mat = ''; yield run(.5, '深呼吸。', '這一步，新訓沒有教。', 1);
          if (g.hemo && !g.dab) { wit(5); bad('手指遇到痔瘡', 1); scene('hemo'); yield ask('你忘記你有痔瘡了。', '它沒有忘記你。', [['嘶——', '']]); }
          const x = r(); if (x < .5) { dirty = 0; g.clean = Math.min(100, g.clean + 8); g.good.push('深層清潔'); scene('paper', { d: 14 }); yield ask('裡面居然還有。', '表面的和平，都是假的。', [['還好有查', '']]); note('用手指塞衛生紙多擦一下，裡面還有。'); }
          else if (x < .82) { dirty = 0; g.good.push('全連最乾淨的屁股'); scene('paper', { d: 0 }); yield ask('白的。真的是白的。', '可以直接送裝備檢查。', [['通過', '']]); note('用手指塞衛生紙複查，合格。'); }
          else { g.torn = 1; bad('衛生紙破了', 1.2); scene('torn', { wild }); yield ask('衛生紙破了。', '你看著你的手指。你的手指也看著你。', [['等一下一定要洗手', '']]); note('塞到一半，衛生紙破了。'); } continue; }
        if (a === 'u' && g.src === 'p') { scene('paper', { m: 'sudoku', wild }); const j = yield ask('口袋裡摸出半張數獨。', '昨天站安全士官，寫到一半的。第三列有兩個 7。', [['直接擦', ''], ['先找出錯在哪', '1 分鐘']]); if (j) { yield run(1, '第三列、第五行……', '你光著屁股在解數獨。', 1.2); g.good.push('解開自己的數獨'); yield ask('原來第二格就錯了。', '你昨天的努力，從第二格開始都是白費。現在它終於有用了。', [['擦了，不留遺憾', '']]); } }
        else if (a === 'u') { scene('paper', { m: 'sudoku' }); const j = yield ask('隔板下面遞來半張數獨。', '「寫不下去了，你拿去用。」第三列有兩個 7。', [['直接擦', ''], ['先幫他找錯在哪', '1 分鐘']]); if (j) { yield run(1, '第三列、第五行……', '你光著屁股在解數獨。', 1.2); g.karma = 1; g.good.push('解開鄰兵的數獨'); yield ask('你告訴他，第二格就錯了。', '隔壁安靜很久。「……難怪我寫了三天。」', [['拿來擦了喔', '']]); } }
        if (a === 'l') { g.leaf = 1; scene('paper', { m: 'leaf', wild }); if (chance(.35)) { g.clean -= 10; bad('用到咬人貓', 1.4); wit(20); g.tag.add('nettle'); note('擦屁股用的那片葉子，是咬人貓。'); yield ask('這片葉子，會咬人。', '咬人貓。隔壁班上過野外求生，你那天在睡覺。', [['嘶——！！', '']]); } else { g.good.push('葉子選得好'); note('用一片大葉子擦屁股，很涼。'); yield ask('涼涼的，很大片。', '祖先都是這樣過來的。', [['感謝大自然', '']]); } }
        if (a === 'd') { scene('paper', { m: 'book' }); yield ask('撕下成功本的一頁。', '心得寫了一整面，從來沒有人看過。今天總算有人用到它。', [['辛苦你了', '']]); }
        if (a === 's') { scene('paper', { m: 'sock' }); yield ask('你脫下一隻襪子。', '它陪你走了五公里，沒想到是走到這裡。', [['謝謝你', ''], ['看另一隻一眼', '']]); }
        if (g.hemo && !g.hurt) { g.hurt = 1; scene('hemo'); const j = yield ask('一碰到，整個人彈起來。', '痔瘡。它一直都在，今天決定自我介紹。', [['咬住袖子，繼續擦', ''], ['改用沾的', '1 分鐘'], ['「啊——！」', '']]); note('擦屁股才發現有痔瘡，超痛。'); if (j === 1) { g.dab = 1; yield run(1, '沾。沾。沾。', '像在幫古董除塵。', 1.2); bad('痔瘡，只能用沾的', .6); } else { bad('有痔瘡還硬擦', 1.2); if (j === 2) { wit(12); g.tag.add('scream'); if (!b.solo) yield ask('隔壁：「生了嗎？」', '整排廁所都在等你回答。', [['「……生了」', '']]); } } }
        mat = { u: 'sudoku', d: 'book', s: 'sock', l: 'leaf' }[a] || ''; let e = .55 + r() * .25 + (c.item === 'wet' ? .15 : 0);
        if (a === 'p') g.paper--; if (a === 'd') { g.diary = 1; e = .35; bad('用成功本擦屁股', 1.2); note('撕了成功本擦屁股。'); } if (a === 's') { g.sock = 1; e = .85; bad('犧牲一隻襪子', 1); note('犧牲了一隻襪子。'); } if (a === 'u') { g.sudo = 1; e = .5; g.good.push('文青擦法'); note('用寫到一半的數獨擦屁股。'); } if (g.dab) e *= .85;
        if (a === 'b') { g.asks = (g.asks || 0) + 1; yield run(.5, '等一個好心人。', '', 1); if (chance(b.solo && !b.vip ? .1 : g.karma ? .85 : .35)) { g.paper += 2; note('隔壁遞來兩張衛生紙。'); yield ask('隔板下面遞來兩張。', g.karma ? '「上次你幫過我。」' : '「省著點用。」', [['弟兄！', '']]); } else { g.beg = (g.beg || 0) + 1; yield ask('一片安靜。', '', [['……', '']]); } continue; }
        first = false; wipes++; g.used++; dirty *= 1 - e; if (S.k > 5 && wipes < 2) dirty = Math.max(dirty, 40); scene('paper', { d: dirty, m: mat, hemo: g.hemo, wild }); yield run(g.dab ? .5 : .25, g.dab ? '沾一下。' : g.hemo ? '擦。嘶——' : '擦。', '', 1);
      }
      g.clean = Math.max(0, g.clean - dirty); if (dirty > 35) note('沒擦乾淨就穿褲子。');
      g.fin = w.t; if (!wild) { yield* flush(S); if (!half) yield* blast(S, b); if (g.guilt && g.boom == null) g.boom = me.stall; }
      let i = 0; if (wild) { yield* bury(); i = yield* rough(); if (i && g.torn) bad('那根手指沒有洗', 1.5); } else { scene('sink', { bald: g.bald }); i = yield ask('洗手台', late() ? '哨音已經響了。' : '', [['洗手', '30 秒'], ['直接跑', '']]); if (!i) yield run(.5, '搓一搓。', '', 1); else { g.clean -= 15; g.dirtyHand = 1; note('沒洗手。'); if (g.torn) { g.clean -= 15; bad('那根手指沒有洗', 1.5); } } }
      w.out(); yield* back(b);
      if (half) { w.lim = null; g.first = { S, win: b, dirt: g.dirt, squat: g.squat, fin: g.fin }; g.half = 2; g.stool = null; note('只拉出一半，另一半留在肚子裡。');
        // 下半場多半排在下午
        me.urge = w.t < 740 ? U(790, 1000) : w.t + U(60, 150); me.limit = me.urge + Math.max(35, c.hold * .6); me.fade = me.limit + c.lag * .5; me.dur = Math.max(4, me.dur * .55); me.base = Math.round(me.dur); me.prog = 0; g.felt = g.over = g.whistle = g.push = g.forced = g.kick = g.caught = g.loud = g.stuck = 0; g.again = 2; g.hands = Math.max(0, g.hands - 1);
        setScene(); w.place = b.end < 381 ? '起床前後' : w.t < b.end ? b.name : place(); scene('bit', { k: 'half' }); yield ask('走出廁所，肚子還有一半。', '它沒有離開，只是中場休息。', [['下半場見', '']], { alert: '沒拉乾淨，等一下還要再來一次' }); return; }
      if (g.half) { g.good.push('分兩次終於拉完'); g.tag.add('two'); note('下半場也拉完了，肚子終於全空。'); }
      if (g.bath && !g.washed) yield* rinse(); if (b.hosp) yield* ride(); else if (b.name === '集合前' && !g.late) yield* dorm(); else yield* lineup(i); yield* finish();
    }
    // 拉完那天晚上才會發生的事，做完這一天就結束
    function* finish() { if (g.bet) yield* duel(g.stool.g); if (g.grudge) yield* revenge(); if (g.guilt) yield* payback(); g.end = 'done'; }
    // 起床前後拉完：不是歸隊，是走回寢室
    function* dorm() { w.lim = null;
      if (w.t < 360) { scene('lie'); w.place = '回寢室'; const i = yield ask(g.clean > 80 ? '屁股很乾淨，躺回床上。' : '屁股有一點黏，還是躺回床上。', `離起床還有 ${Math.max(1, Math.floor(360 - w.t))} 分鐘。全連還在打呼，只有你今天已經贏了。`, [['再睡一下', ''], ['睜著眼睛笑', '']]); g.good.push('拉完還能再躺'); note(i ? '走回寢室，躺著笑到起床號響。' : '走回寢室，舒舒服服再睡一下。'); return; }
      scene('barrack'); w.place = '回寢室'; const i = yield ask('走回寢室，全身都輕了。', `離集合還有 ${Math.max(1, Math.floor(380 - w.t))} 分鐘。棉被折好了，不能躺，只能站著回味。`, [['站著回味', ''], ['幫鄰兵折蚊帳', '']]); if (i) g.karma = 1; note(i ? '拉完回寢室，順手幫鄰兵折蚊帳。' : '拉完回寢室，站著回味。'); }
    // 水壺臭掉了：洗要花時間，不洗要賭
    function* canteen(tight) { if (tight || chance(.45)) return yield* pellets(); scene('canteen'); const i = yield ask('水壺一打開，有味道。', pick(r, ['像去年的綠豆湯，泡過一條抹布。', '裡面有東西在漂。你沒有養過東西。', '上一個用的人，可能裝過牛奶。']), [['徹底洗一次', '5 分鐘'], ['沖兩下就裝', '1 分鐘'], ['閉氣裝滿', '']]);
      if (i === 0) { yield run(5, '搓瓶口，搖沙子，倒掉，再來。', '倒出來的水，第一次是綠的，第二次是黃的。', 4); g.good.push('水壺洗乾淨了'); note('把臭水壺徹底洗過一次。'); return; }
      if (i === 1) yield run(1, '沖兩下。', '', 2); g.jug = i === 1 ? .15 : .35; note(i === 1 ? '臭水壺沖兩下就裝水。' : '臭水壺直接裝滿。'); if (chance(g.jug)) { g.runny = true; g.pend = w.t + U(60, 240); g.sick = '水壺'; } }
    // 水壺裡的 BB 彈：昨天模擬打靶用的。g.bb：told 舉報了、keep 自己藏著、one 喝得到；之後各有後續
    function* pellets() { scene('canteen', { bb: 1 }); const i = yield ask('水壺一搖，喀啦喀啦。', '倒出來十幾顆 BB 彈，昨天模擬打靶用的。有人丟進你的水壺。', [['跟班長舉報', ''], ['倒掉，洗一洗', '3 分鐘'], ['收進口袋，等一下還他', ''], ['不管了，直接裝水', '']]);
      if (i === 0) { g.bb = 'told'; note('水壺裡有 BB 彈，跟班長舉報。'); yield* sgt('班長把 BB 彈倒在手心，一顆一顆數。', '「十三顆。昨天回收，剛好少十三顆。」他把它們收進口袋。「早點名，我來問。」', [['謝謝班長', '']]); }
      else if (i === 1) { yield run(3, '倒，搖，再倒。', '每次以為倒完了，都還有一顆。', 4); g.bb = chance(.35) ? 'one' : ''; if (!g.bb) g.good.push('水壺洗乾淨了'); note('把水壺裡的 BB 彈倒掉，洗乾淨。'); }
      else if (i === 2) { g.bb = 'keep'; note('把水壺裡的 BB 彈收進口袋，準備還給他。'); }
      else { g.bb = 'one'; note('水壺裡有 BB 彈，還是直接裝水。'); } }
    function* bbTold() { g.bb = ''; yield* sgt('「誰把 BB 彈丟進別人水壺！」', '班長攤開手，十三顆白白的。「自己出列，我數到三。」', [['看前面', '']]); const x = r();
      if (x < .4) { g.good.push('BB 彈破案'); note('丟 BB 彈的人自己出列了，是你隔壁床的。'); const i = yield ask('隔壁床的走出去了。', '「報告，我想說這樣水喝起來比較有口感。」他要用鑷子把集合場撿一遍。', [['裝作不知道是誰舉報的', ''], ['陪他一起撿', '']]); if (i) { g.karma = 1; note('陪隔壁床的撿完整個集合場。'); } }
      else if (x < .75) { wit(100); bad('害全連撿 BB 彈', .8); g.tag.add('snitch'); note('沒有人承認丟 BB 彈，全連趴著撿集合場。'); yield* sgt('沒有人出列。「好，全連，趴下。」', '「昨天少的不只十三顆。找！」一百個人趴在地上，都在猜是誰講的。', [['跟著趴下', '']]); if (w.t > me.urge) hold(-10); }
      else { wit(100); bad('被懷疑自導自演', .8); note('舉報 BB 彈，班長懷疑是你自己放的。'); yield* sgt('「水壺是你的，彈也在你那裡。」', '「我現在比較好奇，你怎麼發現得這麼快？」全連慢慢轉過來看你。', [['報告，我口渴', '']]); } }
    function* bbKeep() { if (g.bb !== 'keep') return; g.bb = ''; scene('barrack'); const i = yield ask('口袋裡還有十三顆 BB 彈。', '丟的那個人正在午睡，嘴巴開開的，靴子放在床邊。', [['倒進他的左腳靴子', ''], ['排成一個「屎」字', ''], ['算了，丟掉', '']]);
      if (i === 2) { g.karma = 1; note('把 BB 彈丟掉，冤冤相報何時了。'); return; }
      if (chance(.4)) { wit(100); bad('私藏 BB 彈被抓', 1); note('BB 彈從口袋掉出來，班長以為是你偷的。'); yield* sgt('喀、喀、喀喀喀喀。', '口袋破了一個洞，十三顆滾到班長腳邊。「繳回沒繳清的，原來是你。」', [['報告，不是我……', '']]); return; }
      g.good.push('BB 彈還給他了'); if (i) { note('趁他午睡，用 BB 彈在床邊排了一個「屎」字。'); yield ask('他醒來，看了很久。', '「這是誰寫的？筆順不對。」', [['看天花板', '']]); } else { note('把 BB 彈倒進他的靴子，他走了一下午的健康步道。'); yield ask('起床集合，他走路怪怪的。', '每一步都像在走健康步道。他看你一眼，你看天空。', [['扯平', '']]); } }
    function* bbSip() { if (g.bb !== 'one') return; g.bb = ''; scene('bit', { k: 'bb' }); const i = yield ask('喝水，喀。', '牙齒咬到一顆圓圓的。是早上那批 BB 彈的最後一顆。', [['吐出來', ''], ['已經吞下去了', '']]); if (i) { g.shot = 1; note('不小心吞了一顆 BB 彈。'); } else { note('喝水喝到 BB 彈，吐出來了。'); if (chance(.4)) { yield* sgt('「誰在那邊射擊！」', '那顆 BB 彈彈到黑板，又彈回來。你還維持著吐的嘴型。', [['報告，走火', '']]); wit(100); bad('上課吐 BB 彈', .5); } } }
    // 大地震：早點名先預告，早餐後全部家當搬到集合場
    function* quake0() { const i = yield* sgt('「有人的錢包不見了。」', '「給三十秒，自己拿出來，我當作沒發生過。」一百個人，沒有聲音。「好。' + (lateCall ? '等一下' : '早餐後') + '，大地震。」', [['看地板', ''], ['檢查自己的錢包', ''], ['「報告，今天地震幾級？」', '']]); g.blocked.add(1); g.why = 'quake'; note('有人掉錢包，班長宣布早餐後大地震。');
      if (i === 2) { wit(100); yield* sgt('「你那個櫃子，七級。」', '有人笑了一聲，然後所有人都不敢笑。', [['是……', '']]); bad('多問一句大地震', .4); } }
    function* quake1(b) { scene('quake'); const i = yield ask('「全部東西，搬到集合場！」', '棉被、臉盆、黃埔包、內務櫃裡的每一樣。一百人份，全部下樓。', [['一樣一樣搬', ''], ['用棉被捆一包拖下去', ''], ['趁亂溜去廁所', '']]);
      if (i === 2) { if (w.t < me.urge) note('大地震時溜進廁所躲了一下，沒有感覺。'); else if (chance(.55)) { g.good.push('大地震中的淨土'); note('全連大地震，你趁亂衝廁所。'); if (yield* toilet({ ...b, name: '趁亂上廁所', solo: true })) return 'end'; } else { wit(100); bad('大地震時人不見', 1.2); note('大地震時溜走，變成頭號嫌疑犯。'); yield* sgt('「錢包不見，你人也不見？」', '全連慢慢轉過來看你。', [['報告，我只是想大便', '']]); } scene('quake'); if (w.t < b.end - 8) yield run(4, '回去補搬。', '別人的都搬完了，只剩你的。', 3); }
      else if (i === 1) { yield run(5, '拖著棉被下樓。', '咚、咚、咚。', 3); if (chance(.5)) { wit(100); bad('家當撒在樓梯上', .8); note('棉被在樓梯散開，家當滾了一整層。'); yield ask('棉被散了。', '三條內褲、半包餅乾，還有媽媽寫的信，一路滾到連長腳邊。', [['那不是我的', '']]); } else note('把全部家當捆成一包拖下樓。'); }
      else { yield run(7, '搬第四趟。', '樓梯上一百個人，一半往上，一半往下。', 5); if (w.t > me.urge) hold(-8); note('大地震，家當一樣一樣搬下樓。'); }
      if (g.model) { scene('model'); yield ask('班長拎起你的蚊帳模型。', '「這個……要一千多？」他翻到背面看價錢，看了很久。', [['報告，是精神糧食', '']]); wit(100); bad('蚊帳模型曝光', .6); g.model = 0; note('大地震震出你的蚊帳模型，被沒收。'); }
      scene('quake'); if (w.t < b.end - 6) yield run(4, '一件一件檢查。', '每個人站在自己的家當後面，像在擺地攤。', 3);
      const e = pick(r, [['在他自己的內務櫃後面。', '卡在縫隙裡，還有三隻襪子陪它。'], ['在他自己的黃埔包夾層。', '他說：「啊，我昨天怕掉，所以收起來。」'], ['在他自己的褲子口袋。', '他伸手一摸，臉就白了。全連看著他。']]); scene('quake'); yield ask('錢包找到了。', e[0] + e[1], [['把家當搬回去', '']]); if (w.t < b.end - 1) yield run(b.end - w.t - .5, '搬回樓上。', '沒有人講話。那個人今天會幫全班打水。', 3); note('錢包找到了，' + e[0]); }
    // 中戰：載去營區外的靶場
    // 打靶日怎麼到靶場：坐中戰、走路過去，或是營區裡就有靶場。行軍日不會打靶
    function* depart() { const x = r(); if (x < .4) return yield* sardine();
      if (x < .75) { g.far = 1; scene('march'); w.place = '行軍前往靶場'; note('沒有車，全連走路去靶場。'); yield ask('今天打靶，先用走的過去。', '「車調不到。靶場三公里，就當暖身。」槍自己背，板凳也自己背。', [['出發', '']]); yield* cadence(1); scene('march'); w.place = '行軍前往靶場'; yield run(6, '往靶場走。', '遠遠聽到別連在打了，砰，砰。', 4); if (w.t > me.urge) hold(-6); }
      else { scene('march'); w.place = '帶往營區靶場'; yield run(4, '帶到營區裡的靶場。', '走路五分鐘。班長說這叫地利。', 3); note('全連帶到營區裡的靶場。'); } }
    function* sardine() { g.far = 1; scene('sardine'); w.place = '中戰後車斗'; const i = yield ask('中戰來了，全部上車！', '車上寫限乘二十人。班長說：「再上來十五個，吸氣！」', [['擠最裡面', ''], ['坐車尾吹風', ''], ['站中間抓篷架', '']]);
      yield run(5, '往營區外的靶場。', '膝蓋頂著膝蓋，鋼盔敲著鋼盔。', 3); if (w.t > me.urge) hold(i === 1 ? -4 : -10);
      if (i === 1) { note('坐中戰車尾，吃了一路的沙。'); g.good.push('車尾看風景'); } else note(i ? '在中戰上站著，被人夾到不用抓也不會倒。' : '在中戰最裡面，不知道自己的腳在哪。');
      if (chance(.55)) { const k = yield ask('車上有人放屁了。', '三十五個人，沒有窗戶，還有二十分鐘才到。', [['掀帆布', ''], ['「不是我」', ''], ['「是我，對不起」', '']]); if (k === 0) { g.karma = 1; note('掀開帆布，救了全車。'); } else if (k === 1) { wit(35); bad('全車認定是你放的', .5); note('你第一個說不是你，全車就知道是誰了。'); } else { wit(35); g.good.push('敢屁敢當'); g.karma = 1; note('在中戰上認了那個屁，全車鼓掌。'); } } }
    // 全連洗澡：一小時內自己分配洗澡和拉屎
    function* nobath() { bad('沒洗到澡', .8); g.tag.add('nobath'); note('今天沒洗到澡。'); yield ask('你聞了一下自己。', '隔壁床默默把枕頭換到另一邊。', [['明天再洗', '']]); }
    function* rinse() { const L = Math.floor(g.bath - w.t); if (L < 4) return yield* nobath(); scene('bath'); const i = yield ask('拉完了，澡還沒洗。', `洗澡時間剩 ${L} 分鐘。`, [['衝去洗戰鬥澡', '3 分鐘'], ['擦乾淨就好', '']]); if (i) return yield* nobath(); yield run(3, '戰鬥澡。', '從頭沖到腳，重點是中間。', 2); g.washed = 1; g.clean = 100; g.good.push('拉完馬上洗澡'); note('拉完直接洗澡，全身都是新的。'); }
    function* bath(end) { const t0 = w.t; g.bath = end; w.place = '全連洗澡';
      while (!g.washed && end - w.t >= 4) { if (yield* lost()) return 'over'; const L = Math.floor(end - w.t), q = Math.max(1, Math.round((1 - (w.t - t0) / (end - t0)) * 14 + r() * 4)), wait = Math.min(q, L - 3), want = w.t >= me.urge; scene('bath');
        const o = [['排隊洗澡', `大約等 ${wait} 分鐘`, 'w']]; if (want) o.unshift(['先去拉屎', '', 'go']); if (L > 14) o.push(['等人少一點', '10 分鐘', 'z']);
        const i = yield ask(w.t === t0 ? '全連洗澡！' : `洗澡時間還有 ${L} 分鐘。`, (w.t === t0 ? `${Math.round((end - t0) / 10) * 10} 分鐘內，全連都要洗完。` : '') + `前面排了 ${q * 3} 個人。${want ? '肚子也在排隊。' : ''}`, o), a = o[i][2];
        if (a === 'z') { if (!(yield* pass(w.t + 10))) return 'over'; continue; }
        if (a === 'go') { note('洗澡時間，先去拉屎。'); if (yield* toilet({ name: '洗澡時間', start: w.t, end, hard: end, off: true })) return 'end'; w.place = '全連洗澡'; continue; }
        if (!(yield* pass(w.t + wait))) return 'over'; scene('bath'); const left = Math.floor(end - w.t), k = yield ask('輪到你了。', `還有 ${left} 分鐘。後面的人在敲門。`, [['戰鬥澡', '3 分鐘'], ['好好洗', '10 分鐘']]); yield run(k ? 10 : 3, k ? '好好洗。' : '戰鬥澡。', chance(.25) ? '洗到一半，熱水沒了。' : k ? '你想起自己也是一個人。' : '頭、身體、臉，用同一塊肥皂。', k ? 5 : 2); g.washed = 1; note(k ? '好好洗了一次澡。' : '洗了三分鐘戰鬥澡。');
        if (w.t > end) { yield* sgt('「裡面那個，要不要幫你搓背？」', '全連都集合好了，你頭上還有泡泡。', [['報告，不用！', '']]); wit(100); bad('洗澡洗到遲到', .7); note('洗太久，頂著泡泡集合。'); } else if (k) g.good.push('好好洗了一次澡'); }
      if (!g.washed) yield* nobath(); g.bath = 0; if (w.t < end && !(yield* pass(end))) return 'over'; }
    // 手機上的外面世界
    function* message(m, end) { scene('phone', { a: m });
      if (m === 'love') { const i = yield ask('喜歡的女生回訊息了。', '你三天前傳「在幹嘛」。她回：「剛洗好澡，晚安～」那是昨天的事。', [['秒回', ''], ['想好再回', ''], ['拿給鄰兵看', '']]);
        if (i === 0) { const ok = chance(.45); if (ok) g.good.push('她說你很好笑'); note(ok ? '喜歡的女生說你很好笑。' : '秒回喜歡的女生，被已讀。'); yield ask(ok ? '「你好好笑喔。」' : '已讀。', ok ? '你把這五個字看了四十遍。鄰兵說那是「你是好人」的意思。' : '你盯著那兩個字。上鋪的人問你是不是肚子痛。', [[ok ? '她喜歡我' : '訊號不好吧', '']]); }
        else if (i === 1) { yield run(Math.min(10, end - w.t), '打了又刪，刪了又打。', '你寫了一篇三百字，輔導長看了都會感動。', 5); note('想了十分鐘，傳給喜歡的女生一張貼圖。'); yield ask('最後你傳了一張貼圖。', '是一隻狗在敬禮。', [['應該很可愛', '']]); }
        else { wit(8); g.karma = 1; note('四個鄰兵開會，研究怎麼回喜歡的女生。'); yield ask('四個鄰兵圍過來開會。', '狀況判斷、敵情分析、行動方案三個。投票結果：先不要回。', [['照計畫執行', '']]); } }
      else if (m === 'stock') { const i = yield ask('台股又跌了 1600 點。', '你入伍前一天全部買進。隔壁床叫了一聲，他買得比你高。', [['現在賣掉', ''], ['關掉，當作沒看到', ''], ['掛單加碼攤平', '']]); g.tag.add('stock');
        if (w.t < me.urge && me.urge - w.t < 60) come(); else if (w.t > me.urge) hold(-8); note(['台股跌 1600 點，賣在最低點。', '台股跌 1600 點，你把手機翻過去。', '台股跌 1600 點，掛單加碼攤平。'][i]);
        yield ask(['賣掉之後，它漲了。', '你的肚子看到了。', '單子掛出去了。'][i], ['漲了三百點。你感覺到腸子也在震盪。', '腸胃跟大盤一起往下。寢室裡有五個人同時站起來找衛生紙。', '下個月的薪餉也算進去了。鄰兵拍拍你：「沒關係，在這裡花不到錢。」'][i], [['長期持有', '']]); }
      else if (m === 'none') { const i = yield ask('沒有人傳訊息給你。', '一則都沒有，連廣告都沒有。國防部讓你被世界忘記了。', [['傳給自己「辛苦了」', ''], ['檢查有沒有訊號', ''], ['看看鄰兵有沒有', '']]);
        if (i === 0) { note('沒有人傳訊息，自己傳給自己一句辛苦了。'); yield ask('已讀。', '至少這個人都會回你。', [['我也辛苦了', '']]); } else if (i === 1) { note('訊號滿格，還是沒有人傳訊息。'); yield ask('訊號滿格。', '收訊從來沒有這麼好過。', [['……', '']]); }
        else { g.karma = 1; g.good.push('有人懂你'); note('鄰兵也沒有人傳訊息，你們互傳了一個「嗨」。'); yield ask('他也一則都沒有。', '你們交換了帳號。兩支手機同時震動：「嗨。」', [['嗨', '']]); } }
      else { const i = yield ask('女友傳訊息來了。', `「這週五晚上可以吃飯嗎？那天是我們的紀念日。」你想了想自己當兵當得${g.bad.length > 2 ? '不太榮譽，提早假大概輪不到你' : '還算可以，提早假說不定有機會'}。`, [['「我努力看看」', ''], ['「那天可能要陪班長」', ''], ['去跟班長求情', '']]);
        if (i === 0) { note('跟女友說會努力看看能不能放提早假。'); yield ask('「嗯，我等你。」', '四個字，比三千公尺還重。', [['明天棉被要折好', '']]); } else if (i === 1) { bad('紀念日說錯話', .4); note('跟女友說紀念日要陪班長。'); yield ask('「那你跟班長過。」', '後面沒有貼圖，也沒有句點以外的東西。', [['我開玩笑的……', '']]); }
        else if (chance(g.bad.length > 2 ? .15 : .6)) { g.good.push('拿到提早假'); g.tag.add('leave'); note('為了紀念日去求班長，拿到提早假。'); yield* sgt('班長看著你，很久沒說話。', '「幾週年？」「報告，兩年。」「……禮拜五準時走。花記得買。」', [['謝謝班長！', '']]); }
        else { wit(12); bad('提早假被打槍', .5); note('為了紀念日去求班長，被打槍。'); yield* sgt('「紀念日？」', '「你今天的表現，我也會紀念很久。回去！」', [['是，班長……', '']]); } } }
    // 晚上：手機時間，可以拿來拉屎；有些日子洗澡排在最後
    function* evening(b) { const end = bathE ? b.end : 1200; w.place = '手機時間';
      const msg = pick(r, ['love', 'stock', 'none', 'gf']); scene('phone', msg === 'none' ? { a: 'none' } : {}); const i = yield ask('手機發下來了。', `${end === 1200 ? '20:00' : '21:00'} 收回。${msg === 'none' ? '你等它開機，等它抓訊號，等它震動。' : '三十七則未讀，三十四則是媽媽。'}`, [['打電話回家', ''], ['滑短影片', ''], ['查「好幾天沒大便怎麼辦」', '']]);
      if (i === 0) { yield ask('「有吃飽嗎？有大便嗎？」', '你看了一下四周，小聲回答。', [[days > 2 ? '「……還沒」' : '「有啦」', '']]); g.good.push('打電話回家'); note('打電話回家，媽媽問有沒有大便。'); } else if (i === 1) { scene('phone', { a: 'vid' }); note('滑短影片，一抬頭過了二十分鐘。'); yield run(Math.min(12, end - w.t), '再一支就好。', '', 8); } else { if (me.urge > w.t + 20) { me.urge -= 15; me.limit -= 15; me.fade -= 15; } note('查了怎麼大便，第一個答案是放鬆。'); yield ask('第一個答案：「放輕鬆。」', '第二個是廣告，第三個說你可能懷孕了。', [['關掉', '']]); }
      yield* message(msg, end);
      while (w.t < end - 3) { if (yield* lost()) return 'over'; if (w.t < me.urge) { if (!(yield* pass(Math.min(end, me.urge + DT)))) return 'over'; continue; }
        scene('phone', { a: 'vid' }); w.place = '手機時間'; w.lim = end; const j = yield ask('手機時間，要去嗎？', `剩 ${Math.floor(end - w.t)} 分鐘，手機不能帶進廁所。`, [['衝了！', '犧牲手機時間'], ['再滑二十分鐘', '']]); w.lim = null;
        if (j) { if (!(yield* pass(Math.min(end, w.t + 20)))) return 'over'; continue; } note('放下手機，衝廁所。'); if (yield* toilet({ ...b, start: w.t, end, hard: end })) return 'end'; if (yield* lost()) return 'over'; }
      if (w.t < end && !(yield* pass(end))) return 'over'; if (!bathE) return yield* bath(1260); }
    // 炸了廁所：清掉、貼故障、裝沒事。後兩種晚上會有報應
    function* blast(S, b) { if (b.vip || w.st[me.stall].dead || !chance((S.k === 7 ? .6 : S.k === 6 ? .45 : S.k === 5 ? .15 : 0) + (g.loud && S.k > 4 ? .15 : 0))) return; const s = w.st[me.stall]; s.dirt = 6;
      scene('hall', { pos: me.stall, known: Array(15).fill(null), state: 6, squat: s.squat, st: w.st }); const i = yield ask('你回頭看了一眼。', '水箱上有，門板上有，天花板也有。這裡已經不是廁所，是現場。', [['清乾淨再走', '2 分鐘'], ['貼一張「故障」', ''], ['關門，當作沒這回事', '']]);
      if (i === 0) { yield run(2, '刷。', '你跟你自己的作品，重新認識了一次。', 1.4); s.dirt = 0; g.good.push('自己炸的自己清'); note('把廁所炸了，自己清乾淨。'); return; }
      g.guilt = 1; if (i === 1) { s.dead = true; note(`炸了第 ${me.stall + 1} 間，貼上「故障」就走。`); } else note(`炸了第 ${me.stall + 1} 間，關門就走。`); bad('炸了廁所沒處理', 1); }
    function* duel(mine) { w.t = Math.max(w.t, 1200); w.lim = null; w.place = '當天晚上，寢室'; scene('brag', { duel: 1 }); yield ask('對決時間。', `鄰兵：約 ${g.bet} 公克。你：約 ${mine} 公克。`, [['請裁判宣布', '']]);
      if (mine > g.bet) { g.good.push('大便對決獲勝'); g.tag.add('duel'); note(`大便對決，${mine} 比 ${g.bet}，你贏了。`); yield ask('「……學長好。」', '他立正站好，聲音很小。裁判舉起你的手，沒有人想握。', [['學弟辛苦了', '']]); }
      else { wit(12); bad('大便對決落敗', .4); note(`大便對決，${mine} 比 ${g.bet}，你輸了。`); yield ask('「叫學長。」', '他等這一刻等了一整天。裁判三票全投給他。', [['學長好……', '']]); } }
    function* payback() { if (g.boom != null) me.stall = g.boom; const n = me.stall + 1, night = w.t < 1215; if (night) w.t = 1215; w.lim = null; w.place = '當天晚上'; const x = r();
      if (x < .34) { scene('hall', { pos: me.stall, known: Array(15).fill('busy').map((v, k) => k === n - 1 ? 6 : v), state: 6, squat: w.st[me.stall].squat, st: w.st }); const i = yield ask('晚上，肚子又痛了。', `你衝進廁所，十四間有人。唯一空的是第 ${n} 間。你認得它，它也認得你。`, [['坐下去', ''], ['含淚清乾淨再坐', '']]); g.tag.add('boom'); bad('自食惡果', 1.5); if (i) { g.good.push('終究還是清了'); note(`晚上又想拉，只剩自己炸的第 ${n} 間。清了半小時。`); } else { g.clean = Math.max(0, g.clean - 25); g.debt = 1; note(`晚上又想拉，坐上自己炸的第 ${n} 間。`); } return; }
      if (x < .7) { const i = yield* sgt(`「第 ${n} 間，誰弄的！」`, '班長手上有一張照片，是靴印。「鞋底長怎樣，我一雙一雙對。」', [['「報告，是我！」', ''], ['看天空', '']]);
        if (i === 0) { wit(100); g.good.push('敢做敢當'); yield* sgt('全連倒抽一口氣。', '「……有種。刷子在那邊，刷完早點睡。」', [['謝謝班長', '']]); note('晚點名，當著全連承認是你炸的。'); } else if (chance(.65)) { wit(200); g.tag.add('boom'); g.debt = 1; yield* sgt('「鞋底抬起來。」', `一模一樣。「${no}！連靴子都比你誠實！」`, [['是……', '']]); bad('炸了廁所還不認', 2.5); note('不承認炸廁所，被自己的鞋底出賣。'); } else { g.debt = 1; note('班長對了一百雙靴子，沒對出來。你一夜沒睡好。'); yield ask('沒對出來。', '全連解散。但是隔壁床的醫生一直看你。', [['假裝睡著', '']]); } return; }
      scene('sgt', { duty: true }); const i = yield ask('鄰兵被叫出去刷廁所了。', `他就是排在你後面，用第 ${n} 間的那個。他一直說不是他。`, [['跑去跟他一起刷', ''], ['棉被拉高', '']]); if (i === 0) { g.karma = 1; g.good.push('一起刷廁所的交情'); note('鄰兵幫你背黑鍋，你跑去陪他刷。'); yield ask('他看了你一眼。', '「我就知道是你。」然後遞給你一支刷子。', [['對不起啦', '']]); } else { g.debt = 1; g.tag.add('boom'); bad('害鄰兵背黑鍋', 2); note('鄰兵幫你背黑鍋，你把棉被拉高。'); } }
    function* lineup(dirtyHand) { const A = [], W = g.win, night = /手機|洗澡/.test(W.name), rest = W.hard - 1 - w.t; w.lim = null;
      // 早拉完就把剩下的時間過完，才輪到集合之後的事
      if (rest >= 2 && !g.scold && !(W.solo && /特准|甘油|偷溜|去吐|草叢/.test(W.name))) { const X = /洗澡/.test(W.name) ? ['barrack', '回寢室晾毛巾。', '今天該排的都排出去了。'] : night ? ['phone', '回寢室，繼續滑手機。', '肚子空了，短影片變得更好笑。', { a: 'vid' }] : /打掃/.test(W.name) ? ['clean', '回去繼續掃。', '沒有人發現你少掃一條路。'] : /爽公差/.test(W.name) ? ['yard', '躲回樹蔭下。', '公差還沒結束，班長也還沒回來。'] : /棉被/.test(W.name) ? ['quilt', '回去抱著棉被站好。', '它有一點濕。你不想知道為什麼。'] : /趁亂/.test(W.name) ? ['quake', '混回人群。', '大家還在搬，沒有人發現你少搬三趟。'] : w.t > 720 && w.t < 800 ? ['barrack', '回寢室，躺平。', '整間寢室，只有你不用夾著腿睡。'] : ['yard', '還有 ' + Math.round(rest) + ' 分鐘下課。', pick(r, ['你坐在花圃旁邊，風吹過來，全世界都原諒你。', '你去投了一瓶飲料，慢慢喝。這就是自由。', '別人還在排隊，你在看雲。'])];
        scene(X[0], X[3] || {}); w.place = W.name; yield run(rest, X[1], X[2], Math.max(2, rest / 2.4)); note('拉完還有 ' + Math.round(rest) + ' 分鐘可以休息。'); }
      const inClass = W.solo && /特准|偷溜|去吐|草叢/.test(W.name); if (!night) { skip(1); setScene(); w.place = place(); } let sum = 0; const add = (n, f) => { A.push([n, f]); sum += n; }; // 歸隊之後才發現的事。數字是發生的機率
      if (g.rip) add(.5, function* () { const i = yield ask('褲子沒有東西可以綁了。', '你一手敬禮，一手提褲子。', [['夾著手肘撐住', ''], ['「報告，請求支援！」', '']]); if (i) { yield* sgt('班長拿來一條童軍繩。', '他沒有問，你也沒有說。', [['謝謝班長', '']]); } wit(30); g.tag.add('rip'); bad('提著褲子歸隊', 1); note('提著褲子歸隊。'); });
      if (g.used > 2) add(.07, function* () { scene('boot'); const i = yield ask('後面的人在笑。', '你低頭看，靴子底下拖著一條衛生紙，從廁所一路拖到' + (night ? '寢室。' : '集合場。'), [['假裝是別人的', ''], ['用另一隻腳踩掉', '']]); wit(60); g.tag.add('tail'); bad('靴子拖著衛生紙歸隊', .8); if (i) yield ask('現在兩隻腳都有了。', '', [['……', '']]); note('靴子拖著衛生紙歸隊。'); });
      add(.09, function* () { yield* sgt('「你門沒關。」', '你回頭看廁所。班長搖搖頭，往下指。', [['拉起來', '']]); wit(12); g.tag.add('zip'); bad('拉鍊沒拉', .6); note('拉鍊沒拉就入列。'); });
      if (dirtyHand && !g.scold) add(.4, function* () { scene('meal'); const i = yield ask('班長發點心，一人一顆小饅頭。', '他伸手等你接。你想起剛剛沒洗手。', [['接過來，吃', ''], ['「報告，我不餓」', '']]); g.tag.add('hand'); note(i ? '沒洗手，婉拒了饅頭。' : '沒洗手，還是把饅頭吃了。'); });
      if (g.dirt > 3 || g.smell > 1 || g.k7) add(.35, function* () { scene('laugh'); yield ask(inClass ? '你一坐下，左右各退了半步。' : '你一入列，左右各退了半步。', inClass ? '板凳在地上拖的聲音，很整齊。' : '「向右看齊」的時候，沒有人看你這邊。', [[inClass ? '看黑板' : '立正站好', '']]); wit(10); g.tag.add('smell'); note('入列後，左右的人都退了半步。'); });
      if (days >= 3 && !g.scold) add(days >= 5 ? 2 : .4, function* () { const k = g.stool; const i = yield* sgt('「拉出來沒有？」', `班長當著全連的面問。${days} 天了，大家都在等這個答案。`, [['「報告，拉出來了！」', ''], ['「報告，一部分」', '']]); wit(100); scene('laugh'); yield ask(i ? '「剩下的明天繼續努力！」' : '全連鼓掌。', i ? '有人小聲問：「一部分是多少？」' : k.g > 250 ? '有人喊「安可」。' : '這輩子第一次因為大便得到掌聲。', [['謝謝大家', '']]); g.tag.add('clap'); g.good.push('全連為你鼓掌'); note(`${days} 天沒大，全連為你鼓掌。`); });
      let x = r() * Math.max(1, sum); for (const [n, f] of A) if ((x -= n) < 0) return yield* f(); }
    // 笑過隔壁「清槍蹲下」，晚上靴子裡會有東西
    function* revenge() { if (!chance(.75)) return; w.t = Math.max(w.t, 1200); w.lim = null; w.place = '當天晚上，寢室'; scene('shave'); const i = yield ask('靴子裡有東西，軟軟的。', '滿滿一靴刮鬍泡，上面插著一張紙條。你知道是誰，他也知道你知道。', [['去跟他道歉', ''], ['穿著走一圈給他看', '']]);
      if (i) { wit(12); g.good.push('穿著刮鬍泡走完一圈'); note('靴子被灌刮鬍泡，你穿著它走了一圈，每一步都有聲音。'); yield ask('啵滋、啵滋、啵滋。', '走過他床前的時候，你們兩個都沒忍住，笑了出來。', [['扯平', '']]); } else { bad('靴子被灌刮鬍泡', .8); note('靴子被灌刮鬍泡，你去道歉。他說：「下次先敲門。」'); } }
    function* ride() { w.lim = null; w.place = '回營的車上'; scene('van'); yield ask('回營的車上，只有你醒著。', '肚子空的，屁股乾淨的，冷氣是涼的。你偷偷希望塞車。', [['看窗外', '']]); g.good.push('用到醫院的廁所'); note('在國軍醫院拉完，搭車回營。'); }
    function* flush(S) {
      const sq = w.st[me.stall].squat, pull = (t, x) => { scene('flush', { s: S, squat: sq, run: 1 }); return run(.25, t, x, .11); };
      scene('flush', { s: S, squat: sq }); yield ask(w.t > g.win.hard - 1 && !g.wild ? '沒有時間告別了。' : '最後再看它一眼。', w.t > g.win.hard - 1 ? '哨音還在響。你們就在這裡分開。' : S.k < 3 ? '小小的，很硬，跟你一樣有個性。' : S.k > 5 ? '已經看不出它本來想成為什麼。' : S.g > 250 ? '有點捨不得。這輩子可能不會再有這麼大的成就。' : '它陪了你一整天，現在要去更遠的地方。', [['按下沖水', '']]);
      if (g.win.vip) { yield pull('嘩——', '一次就沖掉。原來馬桶是這樣用的。'); return; }
      if (g.dry) { const i = yield ask('停水，沖不掉。', '按鈕按下去，只有「喀」一聲。', [['去提水沖', '花 1 分鐘'], ['蓋上蓋子就跑', '']]); if (!i) { yield run(1, '提水來回。', '', 1.4); yield pull('倒下去，嘩——', '一桶水，送它最後一程。'); note('停水，自己提水沖。'); } else { w.st[me.stall].dirt = 3; bad('沒沖就跑', 1.5); g.guilt = 1; note('停水，沒沖就跑。'); } return; }
      yield pull('嘩——', pick(r, ['它轉了兩圈，沒有回頭。', '一路好走。', '漩渦很漂亮，你看到最後。'])); const p = .08 + (S.g > 230 ? .14 : 0) + (S.k < 3 ? .08 : 0) + Math.min(.2, (days - 1) * .03) + Math.max(0, g.used - 2) * .06; if (!chance(p)) { if (S.k > 4 && chance(.3)) { scene('flush', { s: { ...S, k: 7 }, squat: sq }); yield ask('沖不乾淨，變成蛋花湯。', '', [['再沖一次', '多花 30 秒']]); yield run(.25, '等水箱裝滿。', '', 1); yield pull('嘩——', '這次它懂了。'); note('沖了兩次才沖掉。'); } return; }
      scene('flood'); note('馬桶塞住了，水一直上來。'); bad('馬桶塞住滿出來', 1.5); let tries = 0;
      for (;;) { const i = yield ask(tries ? '還是不通。' : '水位在上升！', '', [['拿吸盤通馬桶', '1 分鐘，可能噴到'], ['若無其事離開', '可能被抓'], ['向班長報告', '']]);
        if (i === 0) { tries++; yield run(1, '用力壓！', '', 1.2); if (chance(.35)) { g.clean -= 15; bad('被噴到', 1.5); note('通馬桶時被噴到。'); } if (chance(.6)) { note('通了！'); g.good.push('親手通了馬桶'); yield ask('通了！', '', [['繼續', '']]); return; } if (tries > 2) { yield ask('吸盤斷了。', '', [['算了', '']]); break; } }
        else if (i === 1) { w.st[me.stall].dead = true; if (chance(.35)) { yield* sgt(`「${no}！」`, '「那間是你塞的吧？中午給我去刷廁所！」', [['是，班長……', '']]); bad('被抓到落跑，罰刷廁所', 2.5); note('落跑被抓，罰刷廁所。'); } else { note('若無其事離開塞住的馬桶。聽說後來全連被叫進廁所站。'); bad('害全連陪葬', 1); g.guilt = 1; } return; }
        else { yield* sgt('班長看著地上的水。', '「你早餐吃水泥喔？浴廁班，拿吸盤！」', [['謝謝班長', '']]); note('誠實報告馬桶塞住。'); break; } }
      w.st[me.stall].dead = true;
    }
    function* back(b) {
      const l = w.t + 1 - b.hard; if (l <= 0) { if (g.whistle && l > -1) g.good.push('壓線歸隊'); return; }
      g.late = Math.max(g.late, l); note('遲到約 ' + Math.ceil(l) + ' 分鐘。'); const night = /手機|洗澡/.test(b.name), SAY = [['「報告班長，我在拉屎！」', ''], ['「對不起班長！」', '']]; let i;
      // 只晚一點點，門口也沒被抓：還有機會溜進去
      if (l <= 2 && !g.caught && !night && !b.vip && !g.wild) { scene('tent'); if (!(yield ask('隊伍還在整隊。', '班長背對著你，正在罵另一個人。', [['彎腰溜進去', ''], ['大聲喊「報告，入列！」', '']]))) {
          if (chance(.55)) { g.good.push('神不知鬼不覺入列'); note('彎腰溜進隊伍，沒人發現。'); yield ask('你站定的那一秒，班長轉過來。', '「全員到齊！」旁邊的人嘴角在抖。', [['目視前方', '']]); return; }
          g.scold = 1; wit(100); i = yield* sgt('「後面那個彎腰的！」', '「' + no + '！你是在撿錢還是在找屎！」全連一起回頭。', SAY); }
        else { g.scold = 1; wit(12); note('大聲報告入列，班長沒有刁難。'); yield* sgt('班長看了一下手錶。', '「一分鐘。下次前置量抓好。入列！」', [['是，班長！', '']]); return; } }
      else { g.scold = 1;
        if (g.caught) i = yield* sgt('「我剛剛在門口怎麼跟你說的！」', '「三秒鐘！' + no + '，你的一秒是幾分鐘！」', [['「報告，光穿褲子就兩秒！」', ''], SAY[1]]);
        else if (b.vip || g.wild) i = yield* sgt('「' + no + '！現在才回來！」', pick(r, c.rain ? LATE.slice(1) : LATE), SAY);
        else if (night) i = yield* sgt(/洗澡/.test(b.name) ? '「全連都洗好了，你人呢！」' : '「手機都收完了，人呢！」', '「' + no + '，你是睡在馬桶上是不是！」', SAY);
        else { scene('tent'); wit(100); yield ask('「應到一百員，實到九十九員！」', l > 6 ? '「缺一員，事故原因：大號！」兩個人被派去撈你，在走廊跟你撞個正著。' : pick(r, ['「缺一員，事故原因：大號！」值星班長喊得很清楚，整個營區都知道了。', '「那一員在幹嘛？」「報告連長，在大便！」你人還在走廊，聽得一清二楚。', '「缺誰？」全連非常整齊地指向廁所。']), [[l > 6 ? '被架著跑' : '跑！', '']]); i = yield* sgt('「' + no + '！現在才回來！」', pick(r, c.rain ? LATE.slice(1) : LATE), SAY); } }
      if (!i && chance(.4)) { yield* sgt('班長愣了一下。', '「……擦乾淨了沒？入列！」' + (night ? '他轉過去，肩膀在抖。' : '全連笑翻。'), [['擦乾淨了！', '']]); g.good.push('把班長逗笑'); }
      else if (!i || l > 4) { yield* sgt(i ? '「對不起有用，要班長幹嘛！」' : '「你還有臉講！」', '「伏地挺身' + (l > 6 ? '三十' : '二十') + '下！」', [['是！', '']]); bad('罰伏地挺身', 1); }
      else yield* sgt('「入列。」', '他沒有再講話。這比講話可怕。', [['小跑步入列', '']]);
    }

    // ───── 大兵日記：每天熄燈前寫，輔導長真的會看 ─────
    const night = function* () { yield* write(); return score(g); };
    function* write() { if (g.page) return; w.lim = null; g.pon = 0; g.stay = 0; w.t = Math.max(w.t, 1230); w.place = '寫大兵日記'; const show = (m, o) => scene('diary', { m, ...o }); show('');
      const o = [['認真寫', '', 'w'], ['亂寫', '', 'm'], ['抄昨天的', '', 'c'], ['畫圖代替', '', 'd']]; if (chance(.35)) o.push(['趁機反映問題', '', 'r']);
      const m = o[yield ask('寫大兵日記。', pick(r, ['輔導長：「寫滿半頁，寫什麼都可以。」這句話一百個人都信了。', '輔導長說他每一本都會看。他是認真的。', '全寢都在咬筆桿，聽起來像一群老鼠。']), o)][2], END = (text, re, l) => { g.page = { text, re }; note(l); }, R1 = '輔導長翻到你那一頁。';
      if (m === 'w') { const T = high(g, 3), j = yield ask('今天要記哪一件事？', '你想了一下今天。值得寫的，好像都不太能寫。', [...T.map(x => [x[1].replace(/。$/, ''), String(x[0] / 60 | 0).padStart(2, '0') + ':' + String(Math.floor(x[0] % 60)).padStart(2, '0')]), ['寫「今天很充實」', '']]);
        const text = j < T.length ? '今天' + T[j][1].replace(/^今天/, '').replace(/你/g, '我').replace(/^(?=\d)/, ' ') + pick(r, ['特此記錄，供後人參考。', '媽，我很好，這只是日記。', '我覺得自己長大了一點。', '如果重來一次，我還是會這樣做。', '希望明天的我，可以順一點。']) : '今天很充實，學到很多，謝謝班長。'; show('w', { re: 1 });
        if (j < T.length && chance(.25)) { wit(100); g.tag.add('essay'); g.good.push('日記被選為佳作'); END(text, '佳作。已在晚點名朗讀。', '大兵日記被選為佳作，當著全連朗讀。'); yield ask('「這篇很好，我念給全連聽。」', '輔導長念得很有感情，每一個細節都沒有跳過。', [['拜託不要', '']]); return; }
        const re = j < T.length ? pick(r, ['有感情，有細節。細節可以少一點。', '看完了。我先去洗個手。', '寫得很真誠，今天辛苦了。', '下次這種事，不用寫到半頁。']) : '你每天都很充實。身體還好嗎？'; END(text, re, '認真寫完大兵日記。'); yield ask(R1, '紅筆批示：「' + re + '」', [['合上本子', '']]); return; }
      if (m === 'm') { const T = shuf([['「班長很帥」寫十二行', '班長很帥。（以下重複十一行）'], ['寫成打油詩', '起床折棉被，折完肚子累。排隊排到我，哨音叫我回。'], ['「我是鄰兵，他叫我代寫」', '我是隔壁床的，他叫我幫他寫。他今天很好。'], ['用左手寫', '今天字比較醜，因為右手剛剛擦過屁股。'], ['寫成菜單', '早餐：饅頭。午餐：饅頭的心得。晚餐：饅頭的回憶。'], ['寫給前女友', '最近好嗎？我很好。我今天看過六間廁所。'], ['倒數退伍', '離退伍還有很多天。明天會少一天。以上。']], r).slice(0, 3), j = yield ask('要怎麼亂寫？', '半頁大概是八十個字。你決定用二十個字解決。', T.map(x => [x[0], ''])), text = T[j][1], x = r(); show('m', { re: 1 });
        if (x < .3) { bad('大兵日記退回重寫', .5); g.tag.add('redo'); END(text, '退回。五百字。', '大兵日記亂寫，被退回重寫五百字。'); yield ask('「全連只有你在寫這種東西。」', '「重寫，五百字。」輔導長想了想：「……這張我留著。」', [['五百個字……', '']]); }
        else if (x < .5) { wit(100); g.good.push('亂寫寫到全連傳閱'); END(text, '傳閱全連。', '大兵日記亂寫，被全連傳著看。'); yield ask('你的本子傳了一整圈。', '回來的時候，後面多了十四個人的接龍。', [['要稿費', '']]); }
        else { const re = pick(r, ['閱。', '閱。（我也是亂寫的）', '字可以再大一點，這樣比較快滿。', '我大學也這樣交報告。']); if (/我/.test(re)) g.good.push('輔導長懂你'); END(text, re, '大兵日記隨便亂寫。'); yield ask(R1, '紅筆批示：「' + re + '」', [['混過去了', '']]); } return; }
      if (m === 'c') { const text = '今天天氣晴，操課很充實，晚餐很好吃。（同昨天）'; show('c', { re: 1 }); if (chance(.45)) { bad('抄自己的日記被抓', .5); END(text, '你的日期也是昨天的。', '抄昨天的大兵日記，連日期都抄。'); yield ask('「你的今天，怎麼是昨天？」', '日期沒有改。輔導長說，他也希望時間可以停住。', [['馬上改', '']]); } else { END(text, '生活規律，很好。', '抄昨天的大兵日記，沒被發現。'); yield ask(R1, '紅筆批示：「生活規律，很好。」', [['明天再抄一次', '']]); } return; }
      if (m === 'd') { const text = '（畫了一坨，旁邊有三條線，表示在冒煙）'; show('d', { re: 1 }); if (chance(.35)) { g.tag.add('artist'); g.good.push('被選去畫壁報'); END(text, '有天分。明天來找我。', '在大兵日記畫了一坨，被叫去畫壁報。'); yield ask('「畫得不錯，連上壁報缺人。」', '主題是「保密防諜」。你只會畫這一種。', [['我試試看', '']]); } else { const re = pick(r, ['這是山嗎？山很漂亮。', '構圖很穩，左邊可以再高一點。', '冰淇淋要少吃。']); END(text, re, '在大兵日記畫了一坨。'); yield ask(R1, '紅筆批示：「' + re + '」', [['對，是山', '']]); } return; }
      const text = '建議事項：兩百個人，十五個馬桶，請長官來體驗一次。', x = r(); show('r', { re: 1 });
      if (x < .35) { wit(100); g.tag.add('petition'); END(text, '已轉呈連長。', '在大兵日記反映馬桶不夠，連長當眾念出來。'); yield ask('「有人反映，馬桶不夠。」', '連長在晚點名念了出來。全連沒有人看你，但每個人都立正得特別直。', [['目視前方', '']]); }
      else { END(text, x < .7 ? '上次也有人反映，上面回：請多喝水。' : '我也覺得不夠。', '在大兵日記反映馬桶不夠。'); if (x >= .7) g.good.push('輔導長站在你這邊'); yield ask(R1, x < .7 ? '紅筆批示：「上次也有人反映，上面回：請多喝水。」' : '紅筆批示：「我也覺得不夠。」後面有一滴水漬，希望是茶。', [['至少有人看', '']]); } }

    // ───── 一天開始 ─────
    const early = { name: '集合前', start: 330, end: 380, hard: 380, off: true };
    if (c.wake) { while (w.t < 332) w.step(); scene('dark2'); w.place = '起床前';
      const i = yield ask('洞五三洞，你自己醒了。', '離起床還有半小時，廁所沒人。', [['拿手電筒溜去廁所', ''], ['繼續睡', '']]);
      if (!i) { note('起床前摸黑去廁所。'); if (yield* trySit(true)) return yield* night(); } else note('翻身繼續睡。'); }
    while (w.t < 360) w.step();
    scene('barrack'); w.place = '起床、整內務'; note('洞六洞洞，起床。' + (c.type ? `今天${c.plan}。` : '')); if (c.rain) note('外面下雨，廁所地板全是泥水腳印。'); if (c.septic) note('化糞池又出問題，廁所封了好幾間。');
    // 0600–0620：棉被花掉的時間，就是少掉的廁所時間
    // [按鈕, 小字, 幾分鐘, 被抓機率, 外型, 代號]。前兩個天天有，其他的每天最多出現兩個
    const beds = [['慢慢折到有稜有角', '9 分鐘', 9, .04, 'tofu', 'tofu'], ['隨便折一折', '4 分鐘', 4, .4, 'bread', 'bread']], X = [], may = (p, ...x) => { if (chance(p)) X.push(x); };
    may(.35, '裡面硬塞紙板', '3 分鐘', 3, .25, 'card', 'card'); may(.22, '折成三角形挑釁班長', '5 分鐘', 5, 1, 'tri', 'tri'); may(.2, '用電話卡夾出稜角', '6 分鐘', 6, .08, 'tofu', 'phone'); may(.2, '噴水定型', '5 分鐘', 5, .14, 'tofu', 'wet'); may(.18, '昨晚蓋外套睡，棉被根本沒拆', '1 分鐘', 1, .07, 'tofu', 'sleep');
    may(.16, '跟鄰兵換那條十年老棉被', '3 分鐘', 3, .12, 'tofu', 'old'); may(.14, '拿出櫃子裡那條只給班長看的', '1 分鐘', 1, .2, 'tofu', 'two'); may(.18, '坐上去壓扁', '3 分鐘', 3, .28, 'tofu', 'sit'); may(g.paper > 4 ? .18 : 0, '付兩張衛生紙，請折棉被之神出手', `剩 ${g.paper} 張`, 2, .05, 'tofu', 'god'); beds.push(...shuf(X, r).slice(0, 2));
    scene('bed', { v: 'bread' }); const k = yield ask('部隊起床！', '0620 帳篷下集合。先折棉被。', beds.map(x => x.slice(0, 2)));
    const bed = beds[k]; const bk = bed[5]; scene('bed', { v: bed[4], x: bk }); yield run(bed[2], ...({ tri: ['折三角形。', ''], card: ['塞紙板。', ''], phone: ['用電話卡一公分一公分夾。', '卡裡還有十七塊，全部用在稜角上。'], wet: ['噴水，抹平，再噴。', '它有點像豆腐了，連水分都像。'], sleep: ['拍一拍，調正。', '昨天折的，前天折的，都是同一條。'], old: ['推過去，拉過來。', '兩條棉被在走道上交接。'], two: ['把它請出來，放好。', '平常蓋的那條，塞回櫃子裡。'], sit: ['坐上去，數到一百。', '用體重折棉被，也是一種體能。'], god: ['看他折。', '他把衛生紙收進口袋，捲起袖子。'] }[bk] || ['折棉被。', '']), 5); note({ tofu: '棉被折成豆腐。', bread: '棉被隨便折一折。', card: '在棉被裡塞了紙板。', tri: '把棉被折成三角形。', phone: '用電話卡夾出棉被的稜角。', wet: '棉被噴水定型，今晚會有點濕。', sleep: '棉被昨晚根本沒拆，蓋外套睡的。', old: '跟鄰兵換來一條十年的老棉被。', two: '擺出那條只給班長看的棉被。', sit: '用屁股把棉被壓扁。', god: '花兩張衛生紙，請折棉被之神出手。' }[bk]);
    if (bk === 'god') { g.paper -= 2; yield ask('他折完了，你還沒眨眼。', '「中線抓對，人生就對了。」他今年十九歲。', [['謝謝大師', '']]); }
    if (bk === 'old') { g.karma = 1; yield ask('老棉被自己就折好了。', '硬得像一塊板子。十年來它只會這個形狀，大家叫它「死被胎」。', [['向它敬禮', '']]); }
    if (bk === 'sleep' && chance(.4)) { g.cold = 1; yield ask('哈啾！', '棉被睡得很整齊，你睡得很冷。', [['吸鼻子', '']]); }
    if (bk === 'sit' && chance(.35)) { yield ask('你坐著睡著了。', '棉被平了，你也平了。', [['驚醒', '']]); yield run(3, '再壓一次。', '這次睜著眼睛。', 4); note('坐在棉被上睡著了三分鐘。'); }
    // 折完棉被到折蚊帳之間，偶爾來一件小事
    { const x = r(); if (x < .1 && bed[4] !== 'bread') { scene('netx', { v: 'foot', q: bed[4] }); const i = yield ask('上鋪踩著你的棉被下床。', '上鋪沒有梯子。現在豆腐上面有一個靴印，四十三號。', [['重新拍平', '2 分鐘'], ['叫他自己來折', ''], ['說它本來就有花紋', '']]);
        if (i === 0) { yield run(2, '拍。拍。拍。', '', 4); note('上鋪踩到你的棉被，重新拍平。'); } else if (i === 1 && chance(.6)) { g.good.push('上鋪乖乖來賠罪'); bed[3] = Math.max(.02, bed[3] - .1); note('上鋪踩到你的棉被，他來重折，折得比你好。'); } else { bed[3] = Math.min(1, bed[3] + .25); note(i === 1 ? '上鋪踩到你的棉被，說等一下來折。他沒有來。' : '棉被上有一個靴印，你決定叫它花紋。'); } }
      else if (x > .87) { scene('netx', { v: 'mosq' }); const i = yield ask('蚊帳裡有一隻蚊子。', '牠在裡面睡了一整晚。你在外面。', [['打下去', ''], ['打開蚊帳請牠出去', ''], ['一起折進去', '']]); if (i === 0) { g.blood = 1; note('在蚊帳裡打死一隻蚊子，血是你的。'); } else if (i === 1) { bad('被蚊子叮了送別禮', .3); note('放走蚊帳裡的蚊子，牠回頭叮了你一口。'); } else { g.tag.add('coffin'); note('把蚊子跟蚊帳一起折進去。'); } } }
    scene('bed', { v: 'net', q: bed[4] }); const NX = [], net1 = (p, ...x) => { if (chance(p)) NX.push(x); }; net1(.16, '披在枕頭上當披風', '2 分鐘', 2, 1, 3); net1(bed[4] !== 'tofu' ? .4 : .15, '從內務櫃深處拿出一千多塊的蚊帳模型', '1 分鐘', 1, .22, 4); net1(.2, '塞一片九九乘法墊板', '3 分鐘', 3, .14, 5); net1(.13, '搬出學長傳下來的蚊帳磚', '1 分鐘', 1, .25, 6); net1(.13, '塞進內務櫃，說送洗了', '1 分鐘', 1, .5, 7); net1(.18, '抓住兩個角用力甩', '3 分鐘', 3, .2, 8);
    const nets = [['照程序慢慢折', '7 分鐘', 7, .03, 0], ['揉一揉塞平', '2 分鐘', 2, .32, 1], ['跟鄰兵互相拉', '4 分鐘', 4, .12, 2], ...shuf(NX, r).slice(0, 2)], nk = yield ask('折蚊帳。', '折好疊在枕頭上。', nets.map(x => x.slice(0, 2)));
    const net = nets[nk], nt = net[4]; if (nt === 4) { g.model = 1; scene('model'); } if (nt > 4 && nt < 8) scene('netx', { v: ['board', 'brick', 'hide'][nt - 5], q: bed[4] }); yield run(net[2], ...({ 4: ['放上去，調正。', '四個角完美。因為它是塑膠的。'], 5: ['塞墊板，拉平。', '九九八十一，剛好是蚊帳的寬度。'], 6: ['搬。', '一塊木板，外面釘著蚊帳。背面寫了七個學長的名字。'], 7: ['塞。再塞。用膝蓋頂。', '櫃門關起來了，但它在呼吸。'], 8: ['甩！', '啪的一聲，很像曬衣服，也很像打人。'] }[nt] || ['折蚊帳。', '']), 5); if (nt === 8 && chance(.4)) { wit(1); bad('蚊帳甩到鄰兵', .3); yield ask('甩到隔壁床的臉了。', '他頂著一片綠色，沒有說話。', [['「幫你驅蚊」', '']]); } if (g.blood && (nt < 3 || nt === 8)) net[3] += .1; note(['蚊帳折得整整齊齊。', '蚊帳揉成一團塞平。', '跟鄰兵合力折好蚊帳。', '把蚊帳披在枕頭上當披風。', '把一千多塊的蚊帳模型放上去。', '在蚊帳裡塞了九九乘法墊板。', '搬出學長傳下來的蚊帳磚。', '把蚊帳塞進內務櫃，說是送洗了。', '用甩的把蚊帳甩平。'][nt]); const NV = ['neat', 'mess', 'neat', 'cape', 'neat', 'neat', 'neat', 'none', 'neat'][nt]; scene('beds4', { q: bed[4], n: NV });
    yield run(.5, bed[4] === 'tofu' && NV === 'neat' ? '四張床，一樣整齊。' : NV === 'none' ? '四張床，有一張少了東西。' : NV === 'cape' || bed[4] === 'tri' ? '四張床，有一張很有想法。' : bed[4] === 'bread' || NV === 'mess' ? '四張床，有一張特別亂。' : '遠看，四張床都很整齊。', '下鋪右邊是你的。', .35);
    if (chance(.21) && 380 - w.t >= 1) yield* mirror();
    { const tight = 380 - w.t <= 7; if (380 - w.t > 3.2 && chance(tight ? .18 : .38)) yield* canteen(tight); }
    if (380 - w.t > 5) { scene('barrack'); const can = w.t >= me.urge, i = yield ask(`還有 ${Math.floor(380 - w.t)} 分鐘集合。`, can ? '肚子有感覺了。' : '肚子還沒感覺。', [[can ? '衝廁所！' : '去蹲蹲看', can ? '' : '不一定拉得出來'], ['刷牙洗臉，準備集合', '']]);
      if (!i) { if (can) { note('集合前衝廁所。'); g.felt = 1; if (yield* toilet({ ...early, start: w.t })) return yield* night(); } else { note('沒感覺，還是去蹲蹲看。'); if (yield* trySit()) return yield* night(); } } }
    function* trySit(solo) { if (chance(.27)) { come(); g.felt = 1; return yield* toilet({ ...early, start: w.t, solo }); } scene('stall', {}); const m = Math.min(8, 379 - w.t); yield run(m, '蹲著等。', '只有一個屁。', 5); note('蹲了半天，只有一個屁。'); return false; }

    // 服儀：早上才發現鬍子或指甲太長。g.groom 還在就是沒處理，早點名剛好檢查才會被抓
    function* mirror() { const p = g.groom = g.hairy = chance(.5) ? 'beard' : 'nail', B = p === 'beard'; scene('groom', { p }); w.place = '洗手台';
      const i = yield ask(B ? '鏡子裡的人，有鬍子。' : '指甲什麼時候這麼長了。', `離集合還有 ${Math.floor(380 - w.t)} 分鐘。` + (B ? '它們趁你睡覺的時候，先集合完了。' : '裡面還有昨天匍匐前進的土。'), B ? [['現在刮', ''], ['跟鄰兵借刮鬍刀', ''], ['應該沒有人會看', '']] : [['現在剪', ''], ['用牙齒咬', ''], ['應該沒有人會看', '']]);
      if (i === 0) { yield run(U(4, 5), B ? '刮。' : '喀、喀、喀。', B ? '冷水，沒有泡泡，沒有感情。' : '隔壁床說有一片飛到他的牙刷上。', 5); g.groom = ''; note(B ? '早上把鬍子刮乾淨。' : '早上把指甲剪短。'); }
      else if (i === 1) { yield run(U(3, 4), B ? '借來的，有點鈍。' : '咬。', B ? '他說這把陪他三年了。' : '不要去想剛剛折過棉被。', 5); if (chance(.6)) { g.groom = ''; note(B ? '跟鄰兵借刮鬍刀，刮乾淨了。' : '用牙齒把指甲咬短了。'); } else if (B) { g.groom = ''; if (g.paper) g.paper--; bad('刮鬍子刮到流血', .4); note('借來的刮鬍刀太鈍，貼著一張衛生紙集合。'); yield ask('流血了。', '你撕了一張衛生紙貼在下巴。遠看像一面小國旗。', [['貼好，出發', '']]); } else { bad('指甲咬得像鋸齒', .3); note('指甲咬到一半，十根都不一樣長。'); } }
      else note(B ? '發現鬍子沒刮，決定賭一把。' : '發現指甲太長，決定賭一把。');
      if (w.t > 380.5) { bad('集合遲到', .7); note(B ? '為了刮鬍子，早上集合遲到。' : '為了弄指甲，早上集合遲到。'); w.place = '集合場'; yield* sgt('「全連都到了，就差你！」', B ? '「刮很乾淨嘛。乾淨到大家等你！」' : '「手指頭很漂亮嘛。全連都在等它們！」', [['是，班長！', '']]); } }
    function* look() { const p = g.groom, B = p === 'beard'; yield* sgt('「服儀檢查！手伸出來，臉抬起來！」', '班長一個一個看過來，走得很慢。', [['站好', '']]); scene('groom', { p: p || 'nail', ok: p ? 0 : 1 });
      const i = yield ask('班長停在你面前。', p ? B ? '你的下巴，現在可以刷鍋子。' : '你的指甲，現在可以開罐頭。' : '他看你的手，看你的下巴，再看你的手。', [['手伸直，下巴抬高', ''], ['手縮一點，頭低一點', '']]);
      if (!p) { g.good.push('服儀檢查過關'); note('服儀檢查過關。'); return; }
      if (!chance(i ? .6 : .92)) { g.good.push('鬍子指甲沒被看到'); note(B ? '鬍子沒刮，服儀檢查居然過了。' : '指甲太長，服儀檢查居然過了。'); return; }
      note(B ? '服儀檢查，鬍子沒刮被抓。' : '服儀檢查，指甲太長被抓。'); bad('服儀不整', .9); g.blocked.add(1); g.why = g.why || 'look'; g.groom = '';
      yield* sgt(B ? '「你是來當兵，還是來當山大王？」' : '「這指甲是要挖戰壕嗎？」', `「${no}，等一下不用下課！弄到乾淨為止！」`, [['是，班長！', '']]); }

    // 早點名 → 打掃 → 帶隊唱歌 → 早餐 → 內務檢查
    function* rollcall() { const at = () => { scene('tent'); w.place = place(); }; at();
      if (!c.debt && g.bb !== 'told' && days < 7 && chance(c.rain ? .4 : .16)) { const x = SCHED[seg(w.t)]; if (lateCall) { x[1] = '打掃環境'; x[2] = 'clean'; } else if (x[0] === 380) x[1] = '集合，帶開打掃'; w.place = place(); note('今天沒有早點名。'); yield ask('今天不早點名。', c.rain ? '雨太大，連長在走廊看了一眼天空，又走回去了。' : '連長去開會。沒有人問為什麼，怕問了就有。', [['安靜地開心', '']]); skip(2); if (c.type) yield* plan(); return lateCall ? yield* cleaning() : undefined; }
      yield* names(); skip(2); at(); if (chance(g.groom ? .5 : .28)) { yield* look(); skip(1); at(); } if (!c.rain && chance(.56)) { yield* flag(); skip(1); at(); } yield* marchSong('陸軍軍歌'); skip(3); at(); if (g.bb === 'told') { yield* bbTold(); skip(2); at(); }
      if (c.debt) { yield* debt(); skip(1); } if (chance(.16)) { yield* shower(); skip(1); at(); } if (!g.why && chance(c.rain ? .04 : .09)) { yield* quake0(); skip(1); } if (c.type) { yield* plan(); skip(1); } if (lateCall && SCHED[8][2] !== 'clean') note('早點名點到快八點，今天沒有打掃時間。'); return yield* survey(); }
    function* flag() { scene('flag', { p: 0 }); w.place = '升旗典禮'; yield ask('「升旗典禮！全體立正！」', '國歌放完以前，一動都不准動。', [['靠腿，立正', '']]);
      const it = shuf(ITCH.slice(), r), at = new Set([1 + (r() * 2 | 0), 3 + (r() * 3 | 0)]); let n = 0;
      for (let j = 0; j < ANTHEM.length; j++) { scene('flag', { p: (j + 1) / ANTHEM.length });
        const moved = yield run(.5, ANTHEM[j], at.has(j) ? it[n++] : '', .25, { tap: 0, still: 1, btns: [['動一下', '']] });
        if (moved === 0) { g.tag.add('move'); yield ask('你動了。', '國歌還在放。班長沒說話，他在看你。', [['慢慢站回去', '']]); yield* sgt('「剛剛是誰在動！」', `「${no}！國歌都站不好！全連半蹲，謝謝他！」`, [['是，班長！', '']]); bad('國歌放到一半亂動', .8); note('升旗放國歌時亂動，全連半蹲。'); if (w.t > me.urge) hold(-15); return; } }
      g.tag.add('still'); g.good.push('國歌站好站滿'); note('升旗，國歌放完一動也沒動。'); }
    function* debt() { yield* sgt('「昨天炸廁所那個，出列！」', `沒有人動。「${no}，不用看別人。從今天起你是浴廁班。」不知道誰說的，可能是門板。`, [['是，班長……', '早餐後的下課沒了']]); g.blocked.add(1); g.why = 'wash'; for (const x of w.st) if (!x.dead) x.dirt = 0; bad('浴廁班報到', .8); g.tag.add('clean'); note('昨天炸廁所的報應：今天進浴廁班，馬桶被你刷得發亮。'); }
    // 點名：可能點到你，也可能點到隔壁一號的鄰兵。沒點到你就立正不動
    function* names() { const nb = c.no < 2 ? 2 : c.no > 99 ? 99 : c.no + (chance(.5) ? 1 : -1), x = r(), L = x < .35 ? [c.no] : x < .8 ? [nb, c.no] : [nb], call = n => [...(id.slice(0, 2) + String(n).padStart(3, '0'))].map(x => '洞么兩三四五六拐八鉤'[x]).join('');
      for (const n of L) { const me1 = n === c.no, R = '立正，舉右手答「右！」', LL = '立正，舉左手答「右！」', S = '立正，不動', o = me1 ? [R, LL, S] : [S, R, LL], a = o[yield* choose(`「${call(n)}！」`, `${n === L[0] ? '連長點名。' : '連長翻到下一行。'}你的學號是 ${id}。`, o)];
        if (me1 && a === R) { note('早點名，舉右手答右。'); g.good.push('點名答得漂亮'); }
        else if (me1 && a === LL) { bad('舉左手答右', 1); note('早點名舉左手答右，被罵慘。'); yield* sgt('「那是左手！」', `「嘴巴喊右，手舉左，你的身體是兩個單位在管是不是！全連伏地挺身二十下，謝謝${no}！」`, [['右！！', '']]); if (w.t > me.urge) hold(-15); }
        else if (me1) { yield* sgt(`「${idSay}！人在不在！」`, '「還沒睡醒是不是？全連，伏地挺身二十下，謝謝他！」', [['右！！', '']]); bad('早點名恍神', .5); note('早點名恍神，全連做伏地挺身。'); if (w.t > me.urge) hold(-15); }
        else if (a === S) note('點到隔壁的鄰兵，你站得很直，沒有動。');
        else { bad('幫鄰兵答右', .7); note('早點名點到隔壁，你也跟著答右。'); yield* sgt('兩個人同時喊了「右！」', `「幾號？你幾號？${no}，自己的號碼都不認得，信要寄給誰！」`, [['對不起班長', '']]); if (w.t > me.urge) hold(-8); }
        skip(1); } }
    function* plan() { yield* sgt(`「今天${c.plan}！」`, `「${c.type % 2 ? gunEarly ? '等一下就出發，' : '取完槍就出發，' : '午休起來就出發，'}${c.type < 3 ? '靶場' : '水壺裝滿、板凳背好，路上'}沒有廁所，要上的在出發前解決！」`, [['是，班長！', c.type % 2 ? '上午沒有廁所可用' : '下午沒有廁所可用']]); }
      function* shower() { scene('shower'); wit(0); const i = yield ask('「昨天晚上，誰在浴室大便！」', '昨晚的畫面又回來了：每一間的水是相通的，它慢慢漂過來，十幾個人光著腳往外衝。', [['看旁邊的人', ''], ['「不是我！」', ''], ['低頭看腳', '']]);
        if (i === 1) { wit(30); g.tag.add('shower'); yield ask('根本沒有人問你。', '現在大家都在看你了。', [['真的不是我', '']]); note('浴室有人大便，你第一個說不是你。'); bad('浴室大便頭號嫌疑犯', 1); } else note(i ? '浴室有人大便，你低頭檢查自己的腳。' : '浴室有人大便，全連互看，沒有人承認。'); }
    function* survey() { if (days < 3 || g.evsoftener) return; g.evsoftener = 1; if (days >= 7) return yield* enema();
      const i = yield* sgt('「誰還沒大便的，舉手！」', days >= 5 ? '班長手上有名單。他一邊看名單，一邊看你。' : '一百個人站得很直，沒有人想當第一個。', [['舉手承認', ''], ['看天空', ''], ['小聲說「有一點」', '']]);
      if (i === 0) { wit(100); yield* sgt(`「幾天？」「報告，${'零一二三四五六七八九十'[days] || days}天！」`, '後面有人倒抽一口氣。醫官塞給你兩顆軟便劑。', [['是，謝謝醫官！', '']]); g.soft = 1; me.dur = Math.max(4, me.dur - 2); me.base = Math.max(4, me.base - 2); if (me.urge > w.t + 60) { const d = (me.urge - w.t) * .4; me.urge -= d; me.limit -= d; me.fade -= d; } note(`當著全連的面說自己 ${days} 天沒大。`); g.tag.add('survey'); }
      else if (days >= 5 && chance(.6)) { wit(100); yield* sgt(`「${no}，名單上寫你 ${days} 天！」`, '「大便都不誠實，還能信你什麼？」', [['報告，正在努力！', '']]); bad('隱瞞大便天數', .6); note(`隱瞞 ${days} 天沒大，被當場唸出來。`); g.tag.add('liar'); }
      else note(i === 1 ? '班長問誰沒大便，你看著天空。' : '你說「有一點」，班長決定不問是多少。'); }
    function* enema() { scene('enema'); wit(100); note('第七天，醫官拿出甘油球。'); const i = yield ask('第七天了。', '醫官從包包裡拿出一顆甘油球，全連自動讓出一條路。', [['「報告，我自己來。」', ''], ['「報告，我覺得快有了！」', '']]);
      if (i && chance(.35)) { note('用「快有了」躲過甘油球。'); g.tag.add('dodge'); return; } if (i) yield* sgt('「你昨天也說快有了。」', '醫官的手很穩。', [['……', '']]);
      note('甘油球已投彈。'); g.tag.add('enema'); come(); g.felt = 1; me.dur = 4; me.base = 4; g.soft = 1; g.food += 60; me.limit = w.t + 9; me.fade = w.t + 16; yield ask('醫官：「夾住，等五分鐘再去。」', '過了四十秒，你發現五分鐘是一種信仰。', [['跑！！！', '']]);
      g.runny = g.runny || false; return (yield* toilet({ name: '甘油球生效中', start: w.t, end: w.t + 20, hard: w.t + 20, off: false, solo: true })) ? 'end' : 0; }
    function* pack() { if (g.paper > 4) return; scene('barrack'); const i = yield ask('內務櫃裡還有一包衛生紙。', `方方正正，封膜完整，是擺給班長檢查用的。你口袋裡剩 ${g.paper} 張。`, [['拆了', ''], ['不能動，那是展示品', '']]); if (i) { note('沒動檢查用的衛生紙。'); return; } g.paper += 8; g.pack = 1; note('拆了檢查用的衛生紙。'); }
    function* packcheck() { if (!g.pack || !chance(.45)) return; scene('barrack'); yield* sgt('「這包怎麼是扁的？」', '班長拎著你那包衛生紙，像在看一隻死掉的動物。「它昨天還是方的。」', [['報告，它瘦了', ''], ]); bad('檢查用衛生紙被抓包', .6); wit(20); g.tag.add('pack'); note('檢查用的衛生紙被發現拆過。'); g.delay[6] = 5; }
    function* cleaning() { if (!chance(.45)) return; scene('clean'); const mine = chance(.4);
      if (mine) { const i = yield ask('你們班今天掃廁所。', '廁所只有你們班。', [['順便蹲一下', w.t >= me.urge ? '' : '不一定拉得出來'], ['認真刷', '']]);
        if (i) { let all = 1; for (const n of [1, 2]) if (!(yield* rub(Array.from({ length: 7 }, () => 1 + (r() < .5)), `第 ${n} 間，刷！`, '按住，在污漬上來回刷。', '差不多就好', (d, at) => scene('scrub', { d, at, n })))) { all = 0; break; }
          if (!all) { note('掃廁所，刷到一半就說好了。'); if (chance(.5)) { bad('馬桶沒刷乾淨', .4); yield* sgt('班長用手指抹了一下馬桶。', '他把手指舉到你面前。「你要不要聞？」', [['報告，不用', '']]); } return; }
          yield run(3, '剩下十三間。', '刷到後來，你開始認得每一間的個性。', 3); for (const x of w.st) if (!x.dead && x.dirt < 6) x.dirt = 0; g.good.push('廁所被你刷乾淨了'); g.tag.add('shine'); scene('shine'); note('掃廁所，把馬桶都刷乾淨了。'); yield ask('一整排馬桶，都在發光。', '你在馬桶裡看到自己的臉。很久沒有看得這麼清楚了。', [['敬禮', ''], ['捨不得給別人用', '']]); return; } if (w.t < me.urge && !chance(.3)) { scene('stall', {}); yield run(4, '蹲著等。', '只有一個屁，還被同班的聽到。', 4); note('掃廁所時偷蹲，沒有感覺。'); return; } come(); g.felt = 1; note('掃廁所時順便蹲。'); g.good.push('近水樓臺'); return (yield* toilet({ name: '打掃時間', start: w.t, end: w.t > 460 ? 488 : w.t > 420 ? 440 : 415, hard: w.t > 460 ? 488 : w.t > 420 ? 440 : 415, off: false, solo: true })) ? 'end' : 0; }
      const i = yield* sgt('「落葉為什麼還在地上？」', '「掃乾淨！」', [['認真掃', ''], ['趁機抖樹', '可能被抓']]); if (i && chance(.5)) { bad('搖樹被抓', .7); note('搖樹被抓，多掃一條路。'); } else if (i) note('搖樹成功，一次掃完。'); else { const f = () => rub(Array(8).fill(1), '掃落葉。', '按住，把每一堆掃掉。', '掃到旁邊就好', (d, at) => scene('sweep', { d, at })), ok = yield* f();
        if (!ok) { note('集合場的落葉，被你掃到旁邊的草叢裡。'); return; } if (chance(.4)) { scene('sweep'); g.good.push('修練到心如止水'); note('掃完集合場落葉，一陣風，全部回來了。'); yield ask('一陣風。', '全部回來了，還多帶了幾片。', [['人生', '']]); } else note('掃集合場落葉，一片都不剩。'); } }
    // 唱軍歌：答數、漏答數、音量、起歌，抽一種
    function* marchSong(name) { const t = name || pick(r, ['我有一枝槍', '勇士進行曲', '英雄好漢在一班']); if (!name && SCHED[seg(w.t)][2] === 'march') scene('march', SCHED[seg(w.t)][3] || {}); yield* pick(r, [chant, missing, volume, volume, lead])(t); }
    function* quiz(title, text, right, wrong, what) { const o = shuf([right, ...shuf(wrong, r).slice(0, 2)], r), i = yield ask(title, text, o.map(y => [`「${y}」`, '']));
      if (o[i] === right) { if (w.t > me.urge && chance(.25)) { hold(-10); note('吼太大力，差點噴出來。'); bad('唱歌唱到漏氣', .5); } else note(what + '接對了。'); }
      else { yield* sgt('「唱什麼東西！」', `「是『${right}』！${no}，出列，帶全連重來一次！」`, [['是，班長！', '']]); bad(what + '接錯', .6); note('接錯，出列帶唱。'); if (w.t > me.urge) hold(-12); } }
    function* chant(t) { const j = r() * 10 | 0; yield* quiz(`精神答數：「${V[j]}、${V[j + 1]}！」`, `〈${t}〉唱完。班長指著你：「下一句！」`, V[j + 2], V.filter((_, k) => k < j || k > j + 2), '答數'); }
    function* missing(t) { const j = r() * 9 | 0, m = j + 1 + (r() * 2 | 0), X = V.slice(j, j + 4); yield* quiz(`精神答數少一個：「${X.filter(x => x !== V[m]).join('、')}！」`, '前面那班喊太快，漏了一個。班長看著你：「漏了哪個？」', V[m], V.filter(x => !X.includes(x)), '答數'); }
    function* volume(t) { const i = yield ask(`〈${t}〉，預備，唱！`, '班長從排頭慢慢走過來，耳朵很尖。', [['用丹田吼', ''], ['正常唱', ''], ['對嘴', '']]);
      if (i === 0) { if (w.t > me.urge && chance(.35)) { hold(-15); bad('唱歌唱到漏氣', .5); note('軍歌唱到最高音，下面也跟著唱。'); yield ask('你唱到最高音。', '下面也跟著出聲了。', [['繼續唱，蓋過去', '']]); } else { g.good.push('軍歌唱到班長點頭'); note('軍歌吼得很大聲，班長點頭。'); } }
      else if (i === 1 ? chance(.2) : chance(.5)) { yield* sgt(i === 1 ? '「沒吃飯是不是！」' : '班長把耳朵湊到你嘴邊。', i === 1 ? '「從頭再來！」' : '「奇怪，嘴巴有動，怎麼沒聲音？你一個人唱給全連聽！」', [['是，班長！', '']]); if (i === 2) bad('對嘴被抓', .7); note(i === 1 ? '軍歌太小聲，從頭再唱一次。' : '唱軍歌對嘴被抓，一個人唱完整首。'); if (w.t > me.urge) hold(-8); }
      else note(i === 1 ? '軍歌正常唱完。' : '軍歌對嘴對完，沒人發現。'); }
    function* lead(t) { const i = yield* sgt(`「${no}，起歌！〈${t}〉！」`, '全連都在等你開口。', [['「〈' + t + '〉，預備，唱！」', ''], ['直接開始唱', ''], ['小聲問鄰兵怎麼起', '']]);
      if (i === 0) { g.good.push('起歌漂亮'); note('出來起歌，全連跟上。'); return; } if (i === 2 && chance(.55)) { note('鄰兵用氣音教你起歌，過關。'); return; }
      yield* sgt(i === 1 ? '只有你一個人在唱。' : '「不會問我嗎？問他幹嘛！」', i === 1 ? '「搶什麼拍！全連等你，還是你等全連！」' : '「兩個都出來！」', [['是，班長！', '']]); bad('起歌搶拍', .5); note('起歌起壞了，全連重唱。'); if (w.t > me.urge) hold(-8); }
    // 進餐廳：全連喊「親愛精誠」，聽到「一路」喊「服從」，再一路縱隊進去。喊錯全連退回去重來
    function* enter() { if (!chance(g.door ? .25 : .5)) return; g.door = 1; const old = w.place; w.place = '餐廳門口'; scene('door'); let a = yield* choose('「進餐廳！」', '值星班長站在門口。全連吸了一口氣。', ['「親愛精誠！」', '「服從！」', '「開動！」']); const x = a ? 0 : yield* choose('「一路！」', '第一排的腳已經抬起來了。', ['「服從！」', '「順風！」', '「親愛精誠！」']);
      if (!a && !x) { g.good.push('進餐廳口號喊得漂亮'); note('進餐廳，口號喊得又齊又響。'); if (w.t > me.urge && chance(.25)) { hold(-6); note('喊「服從」的時候太用力，肚子也想服從。'); } w.place = old; return; }
      bad('進餐廳喊錯', .6); note(x === 1 ? '進餐廳，班長喊一路，你接了順風。' : '進餐廳喊錯口號，全連退回去重來。'); yield* sgt(x === 1 ? '「順風？你要去哪裡？」' : '「誰喊的！全連退回去！」', '「十步！重來！喊到隔壁營聽得到為止！」', [['是，班長！', '']]);
      scene('door', { far: 1 }); yield run(2, '全連向後十步。', '味道還聞得到，人已經看不到菜了。', 3); yield ask('「進餐廳！」', '第二次。一百個人都在看你的嘴巴。', [['「親愛精誠！」「一路！」「服從！」', '']]); w.place = old; }
    function* meal(name, menus) { g.fed = SCHED[seg(w.t)][0]; w.place = name; scene('meal'); const M = pick(r, menus).slice(), eat = []; if (menus === MAIN && chance(.07)) { g.food -= 10; yield ask('今天每一道菜都是甜的。', '伙房把糖當成鹽。連湯都很幸福。', [['當作吃甜點', '']]); note(name + '的菜全是甜的，伙房把糖當鹽。'); }
      for (let n = 0; n < 2; n++) { const i = yield ask(n ? '再加一樣？' : `${name}，多拿什麼？`, '', [...M.map(x => [x, FOOD[x][1]]), [n ? '夠了' : '正常吃就好', '']]); if (i >= M.length) break; const x = M.splice(i, 1)[0]; if (x === '防彈豬排' || x === '帶毛豬腳') yield* dish(x); const [gm, tag, risk, col] = FOOD[x]; eat.push(x); g.food += gm; if (col) g.color = col;
        if (tag === '比較好拉') g.soft2 = 1; if (tag === '比較硬') g.hard = 1; if (tag === '更快有感覺' && me.urge > w.t) { const d = Math.min(25, Math.max(0, me.urge - w.t - 5)); me.urge -= d; me.limit -= d; me.fade -= d; } if (risk && !g.runny && chance(risk)) { g.runny = true; g.pend = w.t + U(25, 70); g.bad4 = x; } }
      note(eat.length ? `${name}多吃了${eat.join('和')}。` : `${name}照正常吃。`); }
    const V = ['雄壯', '威武', '嚴肅', '剛直', '安靜', '堅強', '確實', '速決', '沉著', '忍耐', '機警', '勇敢'];
    function* dish(x) { const pork = x === '防彈豬排'; scene('dish', { d: x });
      const i = yield ask(pork ? '筷子插不進去。' : '它還有毛。', pork ? '防彈豬排，名不虛傳。鄰兵說拿兩片可以塞進防彈背心。' : '你看了一下，比你現在的頭髮長。', pork ? [['用咬的', ''], ['敲敲看', ''], ['塞給鄰兵', '']] : [['拔毛再吃', ''], ['閉眼吞下去', ''], ['幫它取名字', '']]);
      if (pork) { if (i === 0) { if (chance(.3)) bad('牙齒被豬排擋下來', .5); g.hard = 1; note('硬把防彈豬排咬完，下巴很痠。'); } else if (i === 1) { wit(4); note('敲防彈豬排，全桌都聽到了。'); yield ask('咚、咚。', '全桌停下來。班長抬頭：「誰在敲門？」', [['繼續吃飯', '']]); } else { g.food -= 40; g.karma = 1; note('把防彈豬排送給鄰兵，他很感動。'); } }
      else if (i === 0) note('幫豬腳拔毛，拔到吃飯時間剩一半。'); else if (i === 1) { g.food += 10; note('閉眼吞了帶毛豬腳，喉嚨癢癢的。'); } else { g.food -= 35; g.tag.add('pig'); note('幫豬腳取名叫阿明，後來吃不下去。'); } }
    const breakfast = function* () { yield* enter(); yield* meal('早餐', MORN); }, lunch = function* () { if (chance(.3)) yield* server(); else yield* enter(); yield* meal('午餐', MAIN); }, dinner = function* () { yield* enter(); yield* meal('晚餐', MAIN); };
    function* server() { const i = yield ask('打飯班少一個人。', '「來一個幫忙抬餐，優先吃！」', [['去抬餐', '多一份主菜'], ['不要', '']]); if (i) return; g.food += 45; me.dur += .5; if (chance(.5)) { g.delay[4] = 6; note('幫打飯班抬餐，收餐桶收到下課少一截。'); } else note('幫打飯班抬餐，多吃一份主菜。'); }
    function* inspection() { if (g.why === 'quake') return; if (c.type % 2 && !chance(.15)) { note('早上要出發，班長沒空檢查內務。'); return; } if (!chance(bed[3])) { if (!chance(net[3])) { note('內務檢查過關。'); if (g.model && chance(.3)) { wit(100); g.good.push('蚊帳模型騙過班長'); note('蚊帳模型被班長當成全連範本。'); yield* sgt('班長盯著你的蚊帳。', '「全連過來看！蚊帳就是要折成這樣！」一百個人圍著你那塊塑膠，輪流讚嘆。', [['謝謝班長……', '']]); } return; }
        { const e = nt === 5 ? ['蚊帳裡滑出一片墊板。', '「九九乘法表？你的蚊帳要考試是不是！」', '蚊帳裡的墊板滑出來，重折。'] : nt === 6 ? ['班長想拿起你的蚊帳，拿不動。', '「這是蚊帳還是建材！」他翻到背面，看到七個名字，最後一個是他自己。', '蚊帳磚被班長搬走，他說要親自保管。'] : nt === 7 ? ['「你的蚊帳呢？」「報告，送洗了。」', '「洗衣場今天公休。」內務櫃的門，這時候自己開了。', '蚊帳從內務櫃裡彈出來，重折。'] : g.blood && nt !== 3 && nt !== 4 && chance(.7) ? ['班長指著蚊帳上的紅點。', '「這誰的血？」「報告，我的。」「誰打的？」「報告，也是我。」他想了一下，還是叫你洗。', '蚊帳上有蚊子血，被叫去洗。'] : 0;
          if (e) { scene('netx', { v: nt === 5 ? 'board' : nt === 6 ? 'brick' : nt === 7 ? 'hide' : 'mosq', q: bed[4] }); yield ask(e[0], e[1], [['報告，我錯了', '早餐後的下課沒了']]); g.blocked.add(1); g.why = 1; bad('蚊帳露餡', .7); note(e[2]); return; } }
        if (g.model) { scene('model'); yield ask('班長敲了敲你的蚊帳。', '叩、叩。蚊帳不應該有這個聲音。', [['立正站好', '']]); yield* sgt('「一千多塊？你一個月領多少？」', '「沒收。真的那條，拿出來折。」', [['是……', '早餐後的下課沒了']]); g.blocked.add(1); g.why = 1; g.model = 0; bad('蚊帳模型被沒收', .8); note('蚊帳模型被敲出聲音，沒收。'); return; }
        scene('beds4', { q: bed[4], n: NV }); if (NV === 'cape') { yield ask('班長停在你的床前。', '枕頭披著蚊帳。', [['立正站好', '']]); if (chance(.35)) { yield* sgt('「……它有名字嗎？」', '「馬上折好。」他在憋笑。', [['是，班長！', '']]); g.good.push('披風枕頭逗笑班長'); note('披風枕頭逗笑班長。'); return; } yield* sgt('「你的枕頭是超人喔？」', `枕頭從二樓飛出去了。「${no}，下去撿！兩節不用下課！」`, [['是……', '早餐後和下一節都沒得下課']]); g.blocked.add(1); g.blocked.add(2); g.why = 1; bad('枕頭被丟下樓', 1.5); note('披風枕頭從二樓飛出去，兩節下課沒了。'); return; } yield* sgt('「這是蚊帳還是海帶？」', '「早餐後不用下課，折到會！」', [['是……', '早餐後的下課沒了']]); g.blocked.add(1); g.why = 1; note('蚊帳被扯開，早餐後的下課沒了。'); return; } scene('beds4', { q: bed[4], n: NV }); yield ask('班長停在你的床前。', '', [['立正站好', '']]);
      if (bed[4] === 'tri') { if (chance(.35)) { yield* sgt('班長看著三角形，沉默很久。', '「……御飯糰喔？重折。」他在憋笑。', [['是，班長！', '']]); g.good.push('三角形棉被逗笑班長'); note('三角形棉被逗笑班長。'); return; }
        yield* sgt('「誰的？這誰的？」', `「${no}！你很幽默嘛！抱著它去帳篷下面站好！」`, [['是，班長！', '早餐後和下一節都沒得下課']]); g.blocked.add(1); g.blocked.add(2); g.why = 'quilt'; bad('抱三角形棉被罰站', 1.5); note('抱著三角形棉被罰站，兩節下課沒了。'); }
      else if (bed[4] === 'card') { yield* sgt('班長抽出一塊紙板。', '「棉被有骨頭喔？重折！」', [['是……', '早餐後不用下課了']]); g.blocked.add(1); g.why = 1; bad('紙板被抽出來', .8); note('棉被裡的紙板被抽出來，重折。'); }
      else if (bk !== 'tofu' && bk !== 'bread') { const e = { phone: ['棉被裡掉出一張電話卡。', '「打電話回家可以，叫棉被打回家不行！」', '棉被裡掉出電話卡，重折。'], wet: ['班長摸了一下棉被，手是濕的。', '「它在流汗，你怎麼沒流汗？重折！」', '棉被太濕，被班長摸出來，重折。'], sleep: ['班長摸了一下你的床，冰的。', '「棉被是發給你蓋的！今天晚上我親自來幫你蓋！」', '沒拆棉被睡覺被發現，班長說今晚要來幫你蓋。'], old: ['棉被角落寫著別人的名字。', '「這個人退伍八年了。你是他嗎！」', '老棉被上寫著學長的名字，被叫去重折。'], two: ['班長打開內務櫃，裡面還有一條棉被。', '「一條上班，一條下班？你比棉被還會排班！」', '第二條棉被被搜出來，沒收。'], sit: ['班長盯著棉被上兩個圓圓的印子。', '「這個形狀，我怎麼好像在哪裡看過？」全寢都在忍。', '棉被上的屁股印被班長認出來，重折。'], god: ['「折得很好。叫折棉被之神折的齁？」', '「他的中線會偏左兩公釐，我認得。自己折一次！」', '折棉被之神的手法被班長認出來，自己重折。'] }[bk];
        yield* sgt(e[0], e[1], [['是……', '早餐後的下課沒了']]); g.blocked.add(1); g.why = 1; bad('棉被露餡', .7); if (bk === 'sit') wit(8); note(e[2]); }
      else { yield* sgt('「這是棉被還是屍體？」', '「不用下課了，給我重折！」', [['是……', '早餐後的下課沒了']]); g.blocked.add(1); g.why = 1; note('棉被被翻掉，早餐後的下課沒了。'); } }
    // 下課被沒收：罰站、重折、刷廁所，都要在那節下課演出來
    function* punish(b) {
      if (g.why === 'quilt' && b.k === 1) { scene('quilt'); wit(100); const i = yield ask('抱著棉被，站在帳篷下。', '下課了。全連從你面前跑去上廁所，每個人都看一眼。「三角的欸。」', [['把臉埋進棉被', ''], ['目視前方', ''], ['「報告，我想上廁所！」', '']]);
        if (i === 0) { if (chance(.5)) { g.good.push('站著也能睡'); note('抱著棉被罰站，站著睡著了。'); yield ask('你睡著了三分鐘。', '全連只有你下課有棉被可以蓋。', [['賺到了', '']]); } else { yield* sgt('「很好睡喔？」', '「棉被舉高！過頭！」', [['是，班長！', '']]); if (w.t > me.urge) hold(-8); note('罰站偷睡，棉被改成舉過頭。'); } }
        else if (i === 1) note('抱著棉被罰站，看全連去上廁所。');
        else if (w.t >= me.urge && chance(.45)) { note('班長准你去上廁所，棉被要一起抱著。'); yield* sgt('「去啊，棉被也抱著去。」', '他在憋笑。「掉到地上，明天折四角形的給我看。」', [['謝謝班長！', '用跑的']]); g.smell++; if (yield* toilet({ ...b, name: '抱著棉被上廁所' })) return 'end'; }
        else { yield* sgt('「你的棉被想不想上？」', '「棉被不想，你也不想。站好！」', [['是，班長！', '']]); note('罰站時報告上廁所，班長先問棉被。'); }
        return; }
      if (g.why === 'quilt') { scene('quilt', { two: 1 }); const i = yield ask('第二節下課，你還抱著它。', '手開始抖了。別連的路過，停下來問：「御飯糰怎麼賣？」', [['「一顆三十五」', ''], ['裝成擺飾', '']]);
        if (i === 0) { if (chance(.55)) { g.good.push('把班長逗笑'); note('罰站時被當成御飯糰攤販，班長笑了。'); yield* sgt('班長背過去，肩膀在抖。', '「……好了啦，棉被放回去。」', [['謝謝班長！', '']]); } else { wit(130); bad('罰站還做生意', .5); note('罰站時賣御飯糰，被班長聽到。'); yield* sgt('「生意不錯嘛！」', '「交互蹲跳三十五下，一塊錢一下！」', [['是……', '']]); if (w.t > me.urge) hold(-10); } } else note('第二節下課，繼續抱著棉被當擺飾。');
        return; }
      if (b.k !== 1) return;
      if (g.why === 'quake') return yield* quake1(b);
      if (g.why === 'wash') { scene('hall', { pos: 6, known: Array(15).fill('busy').map((x, k) => k === 6 ? 0 : x), state: 0, squat: w.st[6].squat, st: w.st }); yield ask('全連在上廁所，你在刷廁所。', '有人推門出來，看到你，把門又關上了。', [['下一間', '']]); note('下課都在刷廁所。'); }
      else if (g.why === 'look') { const B = g.hairy === 'beard'; scene('groom', { p: g.hairy }); yield ask(B ? '下課了，你在刮鬍子。' : '下課了，你在剪指甲。', B ? '班長站在後面看。「逆著刮。再一次。」' : '班長站在後面看。「腳的也剪。」', [['繼續弄', '']]); note(B ? '下課都在刮鬍子。' : '下課都在剪指甲。'); }
      else { scene('bed', { v: 'bread' }); yield ask('外面在下課，你在折棉被。', '全寢只剩你、棉被，和走廊上的笑聲。', [['重來', '']]); note('重折內務，沒得下課。'); }
    }
    // 小飛俠沒有不臭的，只分三級。g.reek：1 臭、2 很臭、3 超級臭
    const REEK = ['', '臭', '很臭', '超級臭'];
    function* raincoat() { const lv = g.reek = 1 + (r() < .6) + (r() < .4); g.smell += [0, 0, .5, 1][lv]; g.pon = 1; scene('poncho', { reek: lv });
      const i = yield ask('「外面下雨，全體穿小飛俠！」', '你這件：<b style="display:inline">' + REEK[lv] + '</b>。' + ['', '普通的霉味，大概三梯沒洗。', '打開的時候，隔壁床往後退了一步。', '蒼蠅飛進去，又飛出來。'][lv], [['憋氣，慢慢找洞', ''], ['直接套下去', ''], ['跟鄰兵共穿一件', '']]);
      if (i === 0) { note(`下雨，穿上${REEK[lv]}的小飛俠。`); if (lv === 3) { yield ask('頭鑽出來，你換了一口氣。', '這是錯誤的決定。眼睛先流淚，然後才聞到。', [['適應一下', '']]); bad('小飛俠超級臭', .5); } return; }
      if (i === 1) { if (chance(.5)) { note(`一次就套進${REEK[lv]}的小飛俠，很帥。`); g.good.push('一秒穿小飛俠'); return; } wit(15); scene('poncho', { lost: 1, reek: lv }); yield ask('洞呢？', '全連看著一坨會走路的綠色，撞上旗桿。' + (lv > 1 ? '裡面還' + REEK[lv] + '。' : ''), [['往光的方向走', '']]); bad('在小飛俠裡迷路', .6); note('在小飛俠裡找不到洞，撞到旗桿。'); return; }
      scene('poncho', { two: 1, reek: lv }); wit(30); g.tag.add('dragon'); if (chance(.5)) { yield* sgt('「那隻雙頭龍，出列！」', '「兩個頭一件雨衣，國防預算有這麼少嗎！」', [['是，班長！（合音）', '']]); bad('雙頭龍出列', .6); } else { g.karma = 1; yield ask('兩個頭，一件雨衣。', '兩個人一起臭，比較不孤單。走路要喊一二。', [['一！二！', '']]); } note('跟鄰兵共穿一件小飛俠。'); }
    function* rifle() { scene('armory'); const x = String(100000 + (r() * 899999 | 0)), fake = [x.slice(0, 4) + x[5] + x[4], x.slice(0, 2) + x[3] + x[2] + x.slice(4)].filter(y => y !== x); note('軍械室取槍。'); { const x = SCHED[seg(w.t)]; if (x[2] === 'armory') { x[1] = w.t < 420 ? '扛槍集合' : '扛槍帶往教室'; x[2] = 'tent'; } }
      yield ask('軍械室取槍。', `你的槍號是 <b style="display:inline">${x}</b>。`, [['記住了', '']]); skip(4); if (!chance(.55)) return; const o = shuf([x, ...fake], r); const i = yield* sgt(`「${no}，槍號！」`, '「大聲報出來！」', o.map(y => [y, '']));
      if (o[i] === x) { g.good.push('槍號答對'); note('槍號答對。'); } else { yield* sgt('「那是你的槍嗎！」', '「交互蹲跳，邊跳邊念！」', [['是！', '']]); bad('槍號答錯', .6); note('槍號答錯，罰交互蹲跳。'); if (w.t > me.urge) hold(-15); } }
    function* giveback() { scene('armory'); w.place = '擦槍、還槍'; { const x = SCHED[seg(w.t)]; if (x[2] === 'armory') { x[1] = '收操、小盥洗'; x[2] = 'barrack'; } } if (g.noGun) return; const i = yield ask('擦槍，還槍。', '班長在檢查槍管。', [['擦乾淨', '8 分鐘'], ['隨便擦擦', '2 分鐘，可能被退']]); yield run(i ? 2 : 8, '擦槍。', '', 6); if (i && chance(.5)) { yield* sgt('「這叫擦過？」', '「重擦！」', [['是，班長！', '']]); g.delay[gunLate ? 10 : 9] = 6; bad('槍沒擦乾淨', .5); yield run(6, '重擦。', '', 6); note('槍沒擦乾淨，被退回重擦。'); } else note('還槍。'); }
    // ───── 身體不舒服、轉診 ─────
    const ILL = [['head', '頭痛痛的', '你按了按頭。分不出是頭在痛，還是鋼盔在痛。', '我頭很痛'], ['throat', '喉嚨痛', '昨天答數太認真。只有你一個人認真。', '我喉嚨很痛'], ['shoulder', '肩頸痠痛', '脖子轉到右邊，就不太想轉回來。', '我肩頸很痠'], ['wrist', '手腕不太舒服', '拿槍拿的。跟手機沒有關係。', '我手腕不舒服'], ['heel', '腳後跟在痛', '新靴子還沒認識你，先咬你一口。', '我腳後跟很痛'], ['waist', '腰痛', '彎腰撿菸蒂，撿到一半就停在那裡。', '我腰很痛'], ['fever', '燙燙的，沒精神', '鄰兵摸你的額頭，然後在褲子上擦了擦手。', '我好像發燒了']];
    if (g.cold) g.illAt = U(395, 455); else if (chance(.32)) { const x = r(); g.illAt = x < .45 ? U(365, 455) : x < .85 ? U(480, 790) : U(830, 1110); }
    function* unwell() { g.illAt = 0; const x = g.ill = g.cold ? ILL[r() < .5 ? 1 : 6] : pick(r, ILL); scene('ache', { p: x[0] }); note(x[1] + '。'); bad('身體不舒服', .4);
      const i = yield ask('你覺得自己好像' + x[1] + '。', x[2], [['先撐著', ''], ['喝溫開水', ''], ['跟鄰兵講', '']]);
      if (i === 1) { if (chance(.25)) { g.ill = 0; note('喝了溫開水，居然好了。'); yield ask('好像真的好一點了。', '軍中的萬靈丹，成分是水。', [['醫學奇蹟', '']]); } else { yield ask('沒有用。', '現在你不舒服，而且肚子裡都是水。', [['再觀察看看', '']]); if (w.t > me.urge) hold(-4); } }
      if (i === 2) yield ask('「班長問轉診的時候，你就舉手啊。」', '他左右看了一下，壓低聲音：「醫院的廁所，有冷氣。」', [['記在心裡', '']]); }
    const sick = k => function* () { if (g.trip || !chance(g.ill ? .92 : g.asked ? .12 : .3)) return; g.asked = 1;
      const i = yield* sgt('「有沒有人要轉診？」', '「真的不舒服的才舉手。想去醫院吹冷氣的，我看得出來。」', [['手放好', ''], ['舉手轉診', '']]); if (!i) { if (g.ill) note('不舒服，但沒有舉手轉診。'); return; }
      const S = '「報告，', A = [...(g.ill ? [[S + g.ill[3] + '」', '', 'ill']] : []), [S + '我全身都不舒服」', '', 'all'], [S + '我心裡不舒服」', '', 'mind'], [S + '我想大便」', '', 'poop']], a = A[yield* sgt('「' + no + '，哪裡不舒服？」', '班長上下看了你一遍，像在驗槍。', A.map(x => [x[0], x[1]]))][2];
      if (a === 'ill' || a === 'all' && chance(g.ill ? .75 : .15)) return yield* hospital(k);
      if (a === 'mind') { g.blocked.add(k); g.talk = k; note('說心裡不舒服，班長幫你約了輔導長。'); yield* sgt('班長的表情變了。', '他把聲音放得很小：「下一節下課，輔導長在等你。沒事的。」', [['謝謝班長', '下一節下課要去找輔導長']]); return; }
      if (a === 'poop' && w.t >= me.urge && chance(.55)) { g.good.push('誠實是最好的轉診'); note('轉診的時候說想大便，班長放你去。'); yield* sgt('班長把轉診單折起來。', '「廁所在後面，不用轉。八分鐘。」', [['謝謝班長！', '用跑的']]); const end = w.t + 9; if (yield* toilet({ name: '特准上廁所', start: w.t, end, hard: end, off: false, solo: true })) return 'end'; return; }
      g.blocked.add(k); g.tag.add('zap'); bad('裝病被電', 1.5); wit(100); if (w.t > me.urge) hold(-20); note('沒事舉手轉診，被電到飛起來。'); scene('zap');
      yield ask('你被電到飛起來。', a === 'poop' ? '「想大便你轉什麼診！醫院是你家廁所是不是！」' : g.ill ? '「全身？連頭髮都不舒服是不是！講清楚！」' : '「臉色比我還紅潤，你哪裡不舒服！我看你是太舒服！」', [['降落', '']], { alert: '下一節下課沒了' }); };
    function* hospital(k) { const ret = k === 2 ? 688 : 1042, away = c.type && (c.type % 2 ? k === 2 : k === 6); let seen = 0, shop = 0, idle = 0; g.trip = ret; g.hosp = 1; if (gun && k !== 2) g.noGun = 1; w.lim = null; note('搭車去國軍醫院轉診。');
      const urged = () => { if (w.t >= me.urge && !g.felt) { g.felt = 1; note('在醫院有屎意了。'); } return w.t >= me.urge; }, go = (m, t, x) => run(Math.max(.25, Math.min(m, me.fade - w.t)), t, x, 16);
      w.place = '轉診專車'; scene('van'); yield go(28, '上車。', '一車七個人，六個一上車就睡著。看起來都很健康。');
      while (w.t < ret - 28) { w.place = '國軍醫院'; if (yield* lost()) return 'over'; const U0 = urged(); scene('hospital', { n: seen ? '078' : '023' });
        const o = []; if (U0) o.push(['去醫院的廁所', '', 'wc']); if (!seen) o.push(['坐著等叫號', '', 'wait']); else o.push(['上車回營', '', 'back']); if (!shop) o.push(['去醫院的便利商店', '', 'shop']); if (!U0 && idle < 2) o.push(['先去廁所坐坐看', '', 'wc']);
        const a = o[yield ask(seen ? '看完醫生了。' : '候診區。冷氣是真的冷氣。', (seen ? '藥袋很大，裡面只有三顆。' : '現在 23 號，你是 78 號。') + (U0 ? '肚子開始催了。' : ''), o)][2];
        if (a === 'back') { if (!away || w.t > ret - 33) break; yield { k: 'run', to: Math.min(ret - 28, U0 ? me.fade : me.urge + DT), title: '司機說等一下。', text: '部隊還在外面，現在回去也沒人。他把椅子放平了。', speed: 20, tap: 1 }; continue; }
        if (a === 'wait') { yield go(45, '等。', '椅子有靠背。你已經忘記椅子有靠背。'); urged(); if (w.t >= me.fade) continue; seen = 1; if (g.ill) { const h = g.ill[0]; g.ill = 0; g.good.push('看過醫生了'); note('看完醫生，領了三天的藥。'); yield ask('醫生看了你三秒。', h === 'heel' ? '「換一雙靴子。」你說不能換。「那換一隻腳。」' : h === 'fever' ? '「多喝水，多休息。」你們兩個都知道第二個不可能。' : '「多久了？」「從入伍那天開始。」他點點頭，寫了很長一串。', [['謝謝醫生', '']]); }
          else { note('醫生說你很健康，還說你演得不錯。'); yield ask('「你沒有病啊。」', '醫生看著你夾緊的腿。「廁所出去右轉。」', [['謝謝醫生', '']]); } }
        if (a === 'shop') { shop = 1; const i = yield ask('便利商店。會自動開門的那種。', '「叮咚。」你差點立正。', [['買御飯糰', ''], ['買冰拿鐵', ''], ['只是站著吹冷氣', '']]); yield go(10, '慢慢逛。', '每一排都看，連電池也看。'); if (i === 0) { g.food += 35; g.good.push('吃到御飯糰'); note('在醫院買到御飯糰。你對三角形的東西有感情。'); } else if (i === 1) { me.dur = Math.max(4, me.dur - 1); if (me.urge > w.t + 15) { const d = (me.urge - w.t) * .5; me.urge -= d; me.limit -= d; me.fade -= d; } note('喝了冰拿鐵，腸子醒了。'); } else note('在便利商店吹了十分鐘冷氣。'); }
        if (a === 'wc') { if (!U0) { idle++; if (me.urge - w.t < 60) come(); else { yield go(5, '坐著。', '沒有動靜。但是這個馬桶好好坐。'); continue; } }
          scene('stall', { vip: 1 }); yield ask('門一打開，你差點哭出來。', '坐式，乾的，有鎖，衛生紙三大捲。門板上一個字都沒有。', [['敬禮，坐下', '']]); g.paper = Math.max(g.paper, 12); g.felt = 1;
          let n = w.st.findIndex(s => s.hosp); if (n < 0) n = w.st.push({ free: 0, dead: false, shut: Infinity, m: null, a: 0, dirt: 0, squat: false, vip: 1, hosp: 1 }) - 1; w.sit(n); const v = { name: '國軍醫院的廁所', start: w.t, end: w.t + 60, hard: w.t + 60, off: false, solo: true, vip: 1, hosp: 1 }; g.win = v; w.place = v.name; if (yield* sit(v)) return 'end'; } }
      if (yield* lost()) return 'over'; w.place = '轉診專車'; scene('van'); yield go(28, '上車回營。', '所有人都看著窗外，沒有人講話。'); g.trip = w.t; urged(); if (yield* lost()) return 'over'; note('轉診回來了。'); }
    const ev = (b, p, kind) => function* () { if (chance(p)) { setScene(); w.place = place(); return yield* event(b, b.start, kind); } };
    const AG = { 1: [...(lateCall ? [[386, gunEarly ? rifle : () => null], [395, () => chance(.35) ? marchSong() : null], [400, breakfast], [425, rollcall]] : [[380, rollcall], [400, gunEarly ? rifle : cleaning], [415, () => chance(.35) ? marchSong() : null], [420, breakfast]]), [440, inspection], [447, pack]], 2: [[470, sick(2)], [470, !gun ? () => null : gunEarly ? cleaning : rifle], [486, () => c.rain && chance(.85) ? raincoat() : null], [490, () => c.type === 1 ? depart() : null], [500, .6]], 3: [[546, cadence], [548, lane], [556, .7]], 4: [[612, bbSip], [628, .75], [696, lunch]], 6: [[800, packcheck], [802, bbKeep], [804, sick(6)], [810, () => c.type === 2 ? depart() : null], [822, .6]], 7: [[864, cadence], [866, lane], [876, .7]], 8: [[946, .7]], 9: [[1005, .45], [1030, !gun || gunLate ? () => null : giveback], [1056, dinner]], 10: [[1120, gunLate ? giveback : bathE ? () => bath(1180) : () => null], [1146, bathE ? 0 : .5]] };

    let endless = true;
    day: for (const b of WIN.slice(1)) {
      for (const [t, f, kind] of AG[b.k] || []) { if (w.t > b.start - (t === 447 ? 1 : 8)) break; if (g.trip && t < g.trip && w.t >= g.trip - 1) continue;
        if (g.illAt && w.t >= g.illAt - 15) yield* unwell();
        if (g.pend && w.t >= g.pend - 30) { come(); me.limit = Math.min(me.limit, w.t + U(25, 50)); me.fade = me.limit + 15; g.felt = 1; g.pend = 0; note('肚子開始翻攪，不妙。'); if (g.virus) { bad('被鄰兵傳染腸胃炎', 1.5); note('被鄰兵傳染腸胃炎了。'); } yield ask('咕嚕嚕嚕……', (g.virus ? '被鄰兵傳染腸胃炎了。' : g.sick ? '早上那個臭水壺，回來找你了。' : g.lax ? '醫生鄰兵的藥發作了。他沒有騙你。' : g.milk ? '冰奶茶發作了。' : g.bad4 ? g.bad4 + '有問題。' : '剛剛買的東西發作了。'), [['完了', '能憋的時間大幅縮短']]); }
        if (!(yield* pass(t))) { endless = false; break day; } setScene(); w.place = place(); const x = typeof f === 'number' ? ev(b, f, kind)() : f(); if (x && /^(end|over)$/.test(yield* x)) { endless = false; break day; } }
      if (w.t < b.start && !(yield* pass(b.start + (g.delay[b.k] || 1) - (g.early[b.k] || 0)))) { endless = false; break; }
      if (g.blocked.has(b.k)) { if (g.pun === b.k && w.t < b.end - 3) { w.place = b.name; scene('book'); yield ask('下課，你在畫格子。', '班長說這麼愛畫線，就把整本畫完。畫到第三頁，你覺得這樣可以下圍棋。', [['繼續畫', '']]); yield run(Math.max(.25, b.end - w.t), '畫格子。', '第七頁。鉛筆短了一截。', 6); note('下課都在成功本上畫格子。'); } else if (g.why && b.k < 3 && !outing(b.start) && w.t < b.end - 3) { w.place = b.name; if ((yield* punish(b)) === 'end') { endless = false; break; } if (w.t < b.end - 1) { const Y = g.why === 'quilt' ? ['繼續站著。', '棉被越抱越重。'] : g.why === 'wash' ? ['繼續刷。', '刷完一間，髒兩間。'] : g.why === 'quake' ? ['把家當歸位。', '你找不到另一隻拖鞋。'] : g.why === 'look' ? ['對著鏡子整理。', '班長說，要看到反光才算。'] : ['重折。再重折。', '外面的笑聲越來越遠。']; g.why === 'quilt' ? scene('quilt', { two: b.k > 1 }) : g.why === 'quake' ? scene('beds4', { q: bed[4], n: NV }) : g.why === 'wash' ? scene('hall', { pos: 7, known: Array(15).fill('busy').map((x, k) => k === 7 ? 1 : x), state: 1, squat: w.st[7].squat, st: w.st }) : g.why === 'look' ? scene('groom', { p: g.hairy, ok: 1 }) : scene('bed', { v: 'bread' }); yield run(b.end - w.t, Y[0], Y[1], 5); } } else if (!outing(b.start) && w.t < b.end - 3) { w.place = b.name;
          if (g.talk === b.k) { scene('talk'); g.food += 15; if (yield ask('輔導長幫你泡了一杯熱可可。', '「來，坐。慢慢講。」他真的很閒，也真的很會聽。', [['開始講', ''], ['「報告輔導長，我想反攻大陸」', '']])) { g.stay = ['talk', '輔導長室']; if ((yield* attack(b)) === 'end') { endless = false; break; } } else { g.good.push('跟輔導長聊開了'); note('跟輔導長聊了一整節下課。'); g.stay = ['talk', '輔導長室']; } }
          else { scene('class'); yield ask('下課了，但不是你的。', pick(r, ['外面很吵。你坐在原位，聽別人衝廁所的腳步聲。', '全班坐得很直。窗外有人在投飲料，咚。', '你看著時鐘。時鐘也看著你。']), [['坐好', '']]); note(b.name + '：被取消了。'); g.stay = ['class', '留在原位']; } }
        else if (w.t >= me.urge && w.t < b.end) note(b.name + '：人在外面，沒有廁所。'); const ok = w.t >= b.end || (yield* pass(b.end)); g.stay = 0; if (!ok) { endless = false; break; } continue; }
      if (b.k === 10) { yield* evening(b); endless = false; break; }
      if (w.t >= b.hard - 3) { if (w.t < b.end) if (!(yield* pass(b.end))) { endless = false; break; } continue; }
      if (b.off && w.t < me.urge && me.urge < b.end - 4 && !(yield* pass(me.urge + DT))) { endless = false; break; }
      if (!outing(b.start) && b.k > 1 && w.t < b.end - 5) { w.place = b.name; if (chance(annoyed(.045))) yield* prank(); if (w.t < me.urge && !b.off && w.t < b.end - 6 && chance(.09)) yield* gym(); }
      if (c.smoke && !g.smoked && !b.off && w.t < b.end - 7 && chance(.75)) { w.place = b.name; scene('yard'); if (!(yield ask('下課。菸癮也下課了。', w.t >= me.urge ? '可是肚子也在催。' : '口袋裡那包菸，從早上就一直頂著你。', [['去吸菸區', ''], ['先不要抽', '']]))) yield* smoke(b); }
      if (!b.off) { const x = yield* free(b); if (x) { endless = false; break; } if (w.t < b.end && !(yield* pass(b.end))) { endless = false; break; } continue; }
      if (w.t >= me.urge && w.t < b.end - 2) {
        scene('yard'); w.place = b.name; w.lim = b.hard; const left = Math.floor(b.hard - 1 - w.t), n = w.queue.length;
        const i = yield ask(`${b.name}，要去嗎？`, `剩 ${left} 分鐘，你大約要拉 ${Math.round(g.runny ? me.dur * .6 : me.base)} 分鐘。${n ? `排隊 ${n} 人。` : ''}`, [['衝了！', b.off ? '犧牲休息時間' : ''], ['忍住', b.k === 4 ? '等午休' : ''], ['去投飲料機', '']]);
        w.lim = null; if (!i) { note(`${b.name}：衝廁所。`); if (armed() && chance(.3)) yield* leaveGun(); if (yield* toilet(b)) { endless = false; break; } if (yield* lost()) { endless = false; break; } } else { note(`${b.name}：忍住。`); if (i === 2) yield* vending(); }
      }
      if (w.t < b.end && !(yield* pass(b.end))) { endless = false; break; }
    }
    // 下半場沒有來：上半場還是算數，只是份量少一點
    if (!g.end && g.half && !(w.t >= me.fade && g.runny)) { const f = g.first; w.lim = null; g.half = 3; g.stool = { ...f.S, half: 0 }; g.win = f.win; g.dirt = f.dirt; g.squat = f.squat; g.fin = f.fin; g.gone = 0; bad('另一半留在肚子裡過夜', 1); note('等到晚上，另一半都沒有再出來。'); w.place = '當天晚上'; scene('barrack'); yield ask('另一半今天不出來了。', '你摸摸肚子，跟它說晚安。它沒有回答，但是有動一下。', [['明天見', '']]); yield* finish(); }
    if (!g.end) g.end = w.t >= me.fade && g.runny ? 'pants' : g.gone ? 'gone' : 'none';
    w.lim = null; if (g.end === 'pants') { note('來不及了。'); g.pon = 0; scene('oops'); yield ask('來不及了。', pick(r, ['它沒有等你同意。那一瞬間，世界很安靜，褲子很溫暖。', '你站著不動。只要不動，就還沒有發生。', '旁邊的人聞了一下空氣，然後很有禮貌地看向遠方。']), [['小碎步，走去浴室', '']]); }
    else if (g.end !== 'done') yield* write(); if (/gone|none/.test(g.end)) note({ gone: '熄燈，屎意沒有再回來。', none: '熄燈，沒拉到。' }[g.end]);
    return yield* night();
  }
  // 今日大事：從一整天的紀錄挑出最值得講的，給日記和分享圖用。[分數, 比對]，沒對到的不算大事
  const BIG = [[0, /，忍住|衝廁所。$|被取消了|沒有廁所|忍住。$|洞六洞洞|大兵日記/],
    [5, /反攻|收復|被噴飛|大鯊魚|A 漫|意願書|都刷乾淨了|內褲被掛|請幫我加油|叫他過來|鞋踩掉|飲用水桶|咬人貓|踩到你留|土堤上全連|趕下來空操|剃光頭|六發，中 6|舉左手|甘油球|二樓飛出|對決|炸了|自己炸的|是你炸|鞋底出賣|被噴到|落跑|成功本擦|襪子|裡面還有|衛生紙破|刮鬍泡|雙頭|假扮|一件小飛俠|頭號嫌疑|為你鼓掌|去看海|徒手|留在馬桶裡|來不及了|是他自己|全車就知道|認了那個屁|班長沒收了瀉藥|自己吞了|家當滾|老棉被上寫|屁股印|蚊帳磚被|幫你蓋|命中馬桶|只拉出一半|下半場也/],
    [4, /被班長抓去搬水|是假的。|一起卡在廁所門口|折返給他看|單挑|被藏在|鞋帶被綁|加了鹽|連長說他沒有|貓炒菜|零錢吃掉|踩中|公司還缺|接了順風|六發，中 0|也跟著答右|班長跟你要菸|最後一根菸|決定戒菸|腸子很滿意|BB 彈|三角形棉被|披風|蚊帳模型被|水一直上來|痔瘡|當著全連|數獨|在國軍醫院拉|划船|清槍|撞到旗桿|被夾|取名叫阿明|連長大聲問好|喊了「報告」|提早假|內務櫃裡彈|掉出電話卡|兩條棉被|第二條棉被|蚊子血|賣御飯糰|御飯糰|跟輔導長對看|搭車去國軍醫院|大地震|尿尿中的連長|亂動，全連|怪聲|泡麵|不用找/],
    [3, /草叢裡遇到|被狗叼走|跟一隻狗|插了一根樹枝|只能假裝|集合遲到|服儀檢查，|敲了你的鋼盔|肚子先擊發|對班長說「火」|出賣了你|喊錯口號|打靶六發|貼著一張衛生紙|乾淨俐落|通了！|屎意消失|腸胃炎|瀉藥|舉過頭|睡著了|臭的小飛俠|換小飛俠|掃把|關燈|潑水|紙條|配音|海帶|被扯開|抽出來|沒擦乾淨|沒沖就跑|夾斷|提著褲子|拉鍊|退了半步|截油槽|一個人唱完|彎腰溜進|跌 #? ?\d* ?點|已讀|貼圖|一坨|蟑螂|折棉被之神|老棉被|只給班長看|屁股把|蓋外套|靴印|蚊子|蚊帳磚|送洗|九九/],
    [2, /當著全連|出列帶唱|沒洗手|槍號答錯|壺|豬腳|豬排|都是甜的|小蜜蜂|中戰|溜去|溜出|爽|賺到空檔|被罵|門外|被抓|錢包|三角形|模型|紙板|噴水|翻掉|遲到約|一動也沒動|輔導長|裝病|轉診|頭給|五子棋|唱軍歌/]];
  const high = (g, n) => { const S = g.log.map((x, i) => { let s = 0; if (!BIG[0][1].test(x[1])) for (const [v, re] of BIG) if (v > s && re.test(x[1])) s = v; return [s, i, x]; }).filter(x => x[0]); const seen = new Set(); return S.sort((a, b) => b[0] - a[0] || a[1] - b[1]).filter(x => !seen.has(x[2][1]) && seen.add(x[2][1])).slice(0, n).sort((a, b) => a[1] - b[1]).map(x => x[2]); };
  // 綽號：[名稱, 說明, 條件, 褒貶]。由上往下第一個符合的（越上面越稀有）。褒貶 0～4 對應 TIER
  const L = (g, re) => g.log.some(x => re.test(x[1])), B = (g, x) => g.bad.some(y => y[0] === x);
  const TIER = ['夯', '頂級', '人上人', 'NPC', '拉完了'];
  const NICK = [['總司令', '有計畫，沒有船', g => g.tag.has('general'), 1], ['大鯊魚', '他靠近的時候，會有配樂', g => g.tag.has('shark') && L(g, /跳得比單槓/), 0], ['保防官', '連貓都不放過', g => g.tag.has('spy'), 3], ['顧人怨', '全連都記得他做過什麼', g => g.hate >= 5, 4], ['長官好', '他叫連長過來找他', g => g.tag.has('invite'), 3], ['四年', '他只是想吹冷氣', g => g.tag.has('career'), 3], ['會發光', '馬桶是他刷的，可以當鏡子', g => g.tag.has('shine'), 0], ['甘油球', '第七天的男人', g => g.tag.has('enema'), 2], ['褲底有事', '洗衣場的人認得他', g => g.end === 'pants', 4], ['超人', '枕頭有披風', g => L(g, /披風枕頭/), 0], ['御飯糰', '抱著棉被站過兩節下課', g => L(g, /三角形棉被/), 4], ['飲用水', '全連那天都不渴', g => g.tag.has('bucket'), 4], ['咬人貓', '他認得那種葉子了', g => g.tag.has('nettle'), 4], ['地雷', '草叢裡有他埋的東西', g => g.tag.has('mine'), 4], ['禮兵', '蹲著也會敬禮', g => g.tag.has('salute2'), 2], ['園藝兵', '他插的那根樹枝，還在', g => g.tag.has('grave'), 2], ['野戰部隊', '大自然就是他的廁所', g => g.wild, 2], ['潛水員', 'S腰帶他撿過', g => L(g, /徒手從馬桶/), 2], ['水電工', '吸盤交給他就對了', g => L(g, /通了！/), 1], ['開門見山', '在小便斗旁敬禮的那個', g => g.tag.has('salute'), 3], ['嫌疑犯', '沒人問就說不是他', g => g.tag.has('shower'), 4], ['尾巴', '走到哪拖到哪', g => g.tag.has('tail'), 4], ['童軍繩', '褲子的事不要問', g => g.tag.has('rip'), 4], ['高壓電', '沒病裝病，被電過的人', g => g.tag.has('zap'), 4], ['清槍官', '他的清槍口令，全廁所都會背', g => g.tag.has('clear'), 3], ['痔在必得', '坐下之前會先深呼吸', g => g.end === 'done' && g.hemo, 3], ['轉診專車', '為了大便，跑到國軍醫院', g => g.end === 'done' && g.win.hosp, 3], ['數獨王', '橫的直的都擦過', g => g.sudo, 2], ['黃金手指', '那根手指，大家都不敢碰', g => g.torn, 4], ['成功本', '精神食糧拿來擦', g => g.diary, 3], ['單腳襪', '永遠少一隻', g => g.sock, 3], ['門神', '他家大門常打開', g => g.tag.has('zip'), 4], ['火力連遺珠', '聲音可以報靶', g => g.tag.has('loud'), 3], ['半秒哥', '咳嗽永遠快半秒', g => g.tag.has('cough'), 3], ['簽名哥', '本間住戶', g => g.tag.has('sign'), 3], ['事故一員', '全營都知道他在哪', g => g.late > 0, 4], ['大水哥', '看到他進廁所，記得穿雨鞋', g => L(g, /落跑被抓|水一直上來/) && !B(g, '被噴到'), 4], ['夾斷俠', '收放自如', g => g.forced, 2], ['方圓半步', '隊伍自動讓開', g => g.tag.has('smell'), 4], ['扁衛生紙', '它昨天還是方的', g => g.tag.has('pack'), 3], ['小蜜蜂受害者', '阿嬤記得他', g => g.runny && L(g, /跟小蜜蜂買/), 3], ['小饅頭', '他沒洗手', g => g.tag.has('hand'), 4], ['掌聲響起', '拉個屎全連鼓掌', g => g.tag.has('clap'), 1], ['連載中', '一坨分上下兩集', g => g.tag.has('two'), 3], ['神射手', '吃下去的，也能命中', g => g.tag.has('shot'), 1], ['報馬仔', '全連都趴過，因為他', g => g.tag.has('snitch'), 4], ['壁報組長', '他只會畫那一種', g => g.tag.has('artist'), 2], ['連載作家', '大兵日記有固定讀者', g => g.tag.has('essay'), 1], ['陳情代表', '兩百人的心聲，他寫下來了', g => g.tag.has('petition'), 1], ['一行文', '半頁的日記，他寫一行', g => g.tag.has('redo'), 3], ['禮儀師', '他幫蚊子折過棺材', g => g.tag.has('coffin'), 2], ['六發六中', '靶助唯一沒罵過的人', g => g.tag.has('ace'), 0], ['左撇子', '嘴巴喊右，手舉左', g => B(g, '舉左手答右'), 4], ['空操王', '他的槍，用嘴巴開火', g => g.tag.has('dry'), 4], ['隔壁靶', '別人的成績，他打的', g => g.tag.has('gift'), 3], ['一路順風', '他進餐廳像在送機', g => L(g, /接了順風/), 3], ['山大王', '他的下巴可以刷鍋子', g => B(g, '服儀不整'), 4], ['六十八元', '髮婆的得意作品', g => g.tag.has('bald'), 3], ['節拍器', '他跟腸子有默契', g => g.tag.has('beat'), 2], ['戒菸第一天', '明天也是第一天', g => g.tag.has('quit'), 2], ['信號彈', '一根菸，全連讓路', g => L(g, /抽到一半，屎意/), 3], ['抓癢哥', '國歌放一半，他先動了', g => g.tag.has('move'), 4], ['石頭', '進來就沒出去過', g => g.end === 'gone', 4], ['守夜人', '熄燈了還在等', g => g.end === 'none', 4], ['模範大兵', '平安拉完，沒人知道他離開過', g => g.end === 'done' && !g.bad.length, 0], ['提早假', '班長也談過戀愛', g => g.tag.has('leave'), 0], ['韭菜', '薪餉還沒領，已經賠完了', g => g.tag.has('stock'), 4], ['棋王', '成功本上沒有輸過', g => g.tag.has('five'), 0], ['原味', '洗澡時間他都在別的地方', g => g.tag.has('nobath'), 4], ['拉屎王', '鄰兵見到他要叫學長', g => g.tag.has('duel'), 0], ['爆破手', '工兵連想挖角他', g => g.tag.has('boom'), 4], ['雙頭龍', '一件雨衣，兩個腦袋', g => g.tag.has('dragon'), 3], ['浴廁班長', '馬桶亮到可以當鏡子', g => g.tag.has('clean'), 1], ['阿明的朋友', '他沒有吃阿明', g => g.tag.has('pig'), 2], ['愛的見證人', '他呼叫過反甲連', g => g.tag.has('anti'), 2], ['划船手', '在馬桶上也能前進', g => g.tag.has('row'), 2], ['大戶', '一條抵三條', g => g.stool && g.stool.g > 300, 1], ['子彈', '一粒一粒的', g => g.stool && g.stool.k === 1, 3], ['香蕉', '標準教材', g => g.stool && g.stool.k === 4, 1], ['快槍', '別人還在脫褲子，他洗手了', g => g.stool && g.me.dur < 5.5, 2], ['木頭人', '蚊子叮他，他不動', g => g.tag.has('still'), 2], ['路人', '平凡的一天，平凡的一坨', () => true, 3]];
  // 綽號前面那句話：看今天有多少人看到你出糗，不是每次都全連皆知
  const lead = g => g.end === 'done' && !g.bad.length ? '平安下莊。大兵日記上，你封自己為' : g.wit >= 200 ? '從今天起，兩個連都叫你' : g.wit >= 100 || g.end === 'pants' ? '從今天起，全連叫你' : g.wit >= 30 ? '從今天起，半個連都叫你' : g.wit >= 10 ? '從今天起，有幾個人私下叫你' : g.wit > 0 ? '看到的那個人，之後都叫你' : g.end === 'done' ? '沒有人看到。只有你自己知道，你是' : '熄燈後躺在床上，你覺得自己是';

  // 事件圖鑑：[名稱, 分類, 比對畫面標題, 幾顆星]。新增事件記得加一筆，測試會檢查每一筆都遇得到
  const EVENTS = [['屎意消失', '拉屎', /^屎意消失了|^它又走了/, 1], ['它回來了', '拉屎', /^它回來了/, 1], ['最後一眼', '拉屎', /^最後再看它一眼|^沒有時間告別/, 1], ['不是你的下課', '課間', /^下課了，但不是/, 1], ['身體怪怪的', '營區', /^你覺得自己好像/, 1], ['有沒有人要轉診', '營區', /有沒有人要轉診/, 1], ['電到飛起來', '營區', /電到飛起來/, 1], ['輔導長的熱可可', '營區', /熱可可/, 2], ['國軍醫院', '營區', /^候診區/, 2], ['醫院的廁所', '廁所', /差點哭出來/, 3], ['隔壁的怪聲', '廁所', /^隔壁傳來奇怪/, 3], ['清槍蹲下', '廁所', /^整間廁所爆笑/, 3], ['半張數獨', '拉屎', /半張數獨/, 2], ['成功本的一頁', '拉屎', /^撕下成功本/, 3], ['再見襪子', '拉屎', /^你脫下一隻襪子/, 3], ['痔瘡', '拉屎', /整個人彈起來/, 1], ['深層清潔', '拉屎', /^裡面居然還有|^白的。真的/, 2], ['衛生紙破了', '拉屎', /^衛生紙破了/, 3], ['靴子裡的刮鬍泡', '報應', /^靴子裡有東西/, 3], ['升旗典禮', '營區', /升旗典禮！/, 1], ['唱軍歌', '營區', /預備，唱！$/, 1], ['出來起歌', '營區', /起歌！/, 1], ['精神答數', '營區', /^精神答數/, 1], ['浴室懸案', '營區', /誰在浴室大便/, 1], ['第七天', '營區', /^第七天了/, 3], ['內務檢查', '營區', /停在你的床前/, 1], ['死被胎', '營區', /^老棉被自己就/, 2], ['折棉被之神', '營區', /^他折完了/, 3], ['坐著睡著', '營區', /^你坐著睡著了/, 3], ['蓋外套睡', '營區', /^哈啾/, 3], ['棉被露餡', '營區', /^棉被裡掉出|手是濕的|你的床，冰的|^棉被角落寫|還有一條棉被|圓圓的印子|之神折的齁/, 2], ['上鋪的靴印', '營區', /^上鋪踩著/, 2], ['蚊帳裡的蚊子', '營區', /^蚊帳裡有一隻/, 1], ['甩蚊帳', '營區', /^甩到隔壁床/, 3], ['蚊帳露餡', '營區', /^蚊帳裡滑出|送洗了|紅點/, 3], ['蚊帳磚', '營區', /你的蚊帳，拿不動/, 3],
    ['照鏡子', '營區', /^鏡子裡的人|^指甲什麼時候/, 1], ['刮到流血', '營區', /^流血了/, 3], ['服儀檢查', '營區', /服儀檢查！/, 1], ['服儀不整', '營區', /當山大王|挖戰壕/, 3], ['沒有早點名', '營區', /^今天不早點名/, 1], ['人在不在', '營區', /人在不在！/, 1], ['舉左手答右', '營區', /^「那是左手/, 1], ['幫鄰兵答右', '營區', /^兩個人同時喊/, 1], ['進餐廳', '營區', /^「進餐廳/, 1], ['一路順風', '營區', /^「順風？/, 2], ['退回去重來', '營區', /^「誰喊的！全連/, 1],
    ['選一塊地', '草叢', /^選一塊地/, 3], ['挖坑', '草叢', /^要挖多深/, 3], ['隔壁那叢草', '草叢', /^隔壁那叢草/, 3], ['跟狗對看', '草叢', /^一隻狗坐/, 3], ['一整班蚊子', '草叢', /^蚊子來了，一整班/, 3], ['芒草', '草叢', /^芒草割到/, 3], ['螞蟻連隊', '草叢', /^螞蟻排成/, 3], ['土堤上的鋼盔', '草叢', /^土堤上/, 3], ['大葉子', '草叢', /^涼涼的，很大片/, 3], ['咬人貓', '草叢', /會咬人。$/, 3], ['自己埋', '草叢', /^自己挖的/, 3], ['誰踩到了', '草叢', /一聲「靠！」/, 3], ['沒有洗手台', '草叢', /^這裡沒有洗手台/, 3], ['全連的水', '草叢', /^全連都看到了/, 3], ['水比較甜', '草叢', /^沒有人看到。/, 3], ['集合遲到', '營區', /就差你！/, 3],
    ['上靶台', '靶場', /^「射手起立/, 1], ['敲鋼盔', '靶場', /^靶助敲了/, 2], ['趕下靶台', '靶場', /^靶助把你從/, 1], ['空操靶台流程', '靶場', /^空操靶台流程/, 1], ['肚子先擊發', '靶場', /^肚子先擊發/, 3], ['打靶合格', '靶場', /，合格。$/, 3], ['六發全中', '靶場', /六發全中/, 3], ['隔壁靶', '靶場', /^報靶：零發/, 3],
    ['大兵日記', '日記', /^寫大兵日記/, 1], ['亂寫一通', '日記', /^要怎麼亂寫/, 1], ['全連佳作', '日記', /我念給全連聽/, 2], ['退回重寫', '日記', /寫這種東西/, 2], ['全連傳閱', '日記', /^你的本子傳了/, 2], ['時間停住', '日記', /^「你的今天/, 1], ['壁報缺人', '日記', /連上壁報缺人/, 1], ['馬桶不夠', '日記', /^「有人反映，馬桶/, 2], ['御飯糰棉被', '營區', /看著三角形|這誰的/, 2], ['披風枕頭', '營區', /超人喔|它有名字/, 3], ['扁掉的衛生紙', '營區', /怎麼是扁的/, 2], ['掃廁所公差', '營區', /今天掃廁所/, 1], ['抽考槍號', '營區', /，槍號！/, 1], ['幫打飯班', '營區', /^打飯班少/, 1], ['誰還沒大便', '營區', /誰還沒大便/, 1], ['小飛俠', '營區', /全體穿小飛俠/, 1], ['超級臭', '營區', /^頭鑽出來/, 3], ['水壺裡的 BB 彈', '營區', /^水壺一搖/, 1], ['BB 彈大審', '營區', /丟進別人水壺/, 2], ['BB 彈復仇', '營區', /還有十三顆/, 2], ['咬到一顆', '營區', /^喝水，喀/, 2], ['彈著點集中', '拉屎', /「叮」一聲/, 3], ['還有一半', '拉屎', /^還有。可是|^夾斷了，裡面/, 1], ['中場休息', '拉屎', /^走出廁所，肚子/, 1], ['下半場', '拉屎', /^下半場開始/, 1], ['來不及了', '拉屎', /^來不及了/, 1], ['另一半不來了', '拉屎', /^另一半今天/, 2], ['小飛俠迷路', '營區', /^洞呢/, 2], ['拉完再躺', '營區', /躺回床上/, 3], ['臭水壺', '營區', /^水壺一打開/, 1], ['大地震', '營區', /搬到集合場/, 2], ['蚊帳模型', '營區', /敲了敲你的蚊帳|盯著你的蚊帳|蚊帳模型/, 3], ['沙丁魚中戰', '營區', /^中戰來了/, 2], ['中戰毒氣室', '營區', /^車上有人放屁/, 2], ['全連洗澡', '營區', /^全連洗澡/, 1], ['手機時間', '營區', /^手機發下來/, 1], ['她回訊息了', '手機', /^喜歡的女生回/, 1], ['台股崩盤', '手機', /^台股又跌/, 1], ['被世界忘記', '手機', /^沒有人傳訊息/, 1], ['紀念日', '手機', /^女友傳/, 1], ['防彈豬排', '營區', /^筷子插不進去/, 2], ['帶毛豬腳', '營區', /^它還有毛/, 2], ['糖當鹽', '營區', /都是甜的/, 1],
    ['髮婆', '課間', /^髮婆來了/, 1], ['比較清爽', '課間', /這樣比較清爽/, 1], ['借賴打', '課間', /^菸有，火沒有/, 1], ['班長要菸', '課間', /你菸呢，來一根/, 3], ['最後一根', '課間', /最後一根，你留著|^「那剛好/, 3], ['火什麼火', '課間', /火什麼火/, 2], ['零個賴打', '課間', /我也在找火/, 2], ['信號彈', '課間', /^抽到一半，肚子/, 3], ['戒菸', '課間', /^你把菸盒塞回/, 2], ['不是我的菸蒂', '課間', /那個菸蒂誰的/, 3], ['沒收下課：服儀', '課間', /你在刮鬍子|你在剪指甲/, 3],
    ['掃落葉', '營區', /^掃落葉。/, 2], ['落葉回來了', '營區', /^一陣風。/, 2], ['馬桶發光', '營區', /都在發光/, 2], ['一噁一噁一痾', '行軍', /^隊伍走散了/, 1], ['全連一個腳步聲', '行軍', /變成一個聲音/, 2], ['踩掉前面的鞋', '行軍', /鞋踩掉了/, 3], ['反攻大陸', '課間', /把熱可可放下來/, 3], ['五十公尺沒過', '課間', /翻開你的資料/, 3], ['補給不是問題', '課間', /補給確實不是問題/, 3], ['民生優先', '課間', /民生問題，優先|糧草未動/, 3], ['收復廁所', '課間', /^第一間，收復了/, 3], ['我的志願', '課間', /上壁報了。$/, 3], ['走路去靶場', '靶場', /先用走的過去/, 2], ['自主訓練', '課間', /^鄰兵在床邊/, 1], ['單挑', '課間', /比 \d+，你/, 1], ['大鯊魚', '課間', /^噹噹/, 1], ['大鯊魚命中', '課間', /^命中。/, 2], ['《軍事地理》', '課間', /一包報紙/, 1], ['地理考你', '課間', /怎麼有一本地理/, 3], ['莒光園地', '課間', /在看莒光園地/, 1], ['保防噴飛', '課間', /^你被噴飛了/, 2], ['三隻貓炒菜', '課間', /炒到變成三隻/, 2], ['外面做什麼的', '課間', /外面做什麼工作/, 2], ['志願役意願書', '課間', /握了很久/, 3], ['先生，還缺人嗎', '課間', /把表收起來/, 3], ['零錢被吃掉', '課間', /^沒有東西掉下來/, 1],
    ['鞋帶綁一起', '惡作劇', /整個人往前倒/, 2], ['小帽不見了', '惡作劇', /^你的小帽不見/, 2], ['最高的內褲', '惡作劇', /掛著一件內褲/, 2], ['請幫我加油', '惡作劇', /貼著一張紙條/, 2], ['鹹水壺', '惡作劇', /是鹹的。$/, 2], ['連長找你', '惡作劇', /連長找你/, 2], ['小蜜蜂', '課間', /^小蜜蜂來了/, 1], ['發財車阿伯', '課間', /^小蜜蜂開發財車/, 1], ['醫生鄰兵', '課間', /入伍前是醫生/, 1], ['鄰兵炫耀', '課間', /^鄰兵一臉舒服/, 1], ['抱棉被罰站', '課間', /^抱著棉被/, 3], ['御飯糰攤販', '課間', /^第二節下課，你還抱著/, 3], ['沒收下課', '課間', /你在刷廁所|你在折棉被/, 1], ['雨天說書', '課間', /帳篷下發呆/, 2], ['五子棋', '課間', /推過來/, 1], ['畫格子', '課間', /你在畫格子/, 2], ['臭雨衣', '課間', /^這件小飛俠，/, 2], ['一樣臭', '課間', /^一樣臭/, 3], ['比較不臭', '課間', /比較不臭的/, 3], ['雨衣毒氣室', '課間', /^你在小飛俠裡/, 2], ['熱食部阿姨', '課間', /^熱食部阿姨/, 2], ['招募士', '課間', /^招募士/, 1], ['敵後投飲料', '課間', /^飲料機就在/, 1], ['出公差', '課間', /兩個公差|還看後面/, 1], ['截油槽', '課間', /^味道衝上來/, 2], ['爽公差', '課間', /班長不見了/, 1], ['督導來了', '課間', /等一下有督導/, 2], ['營區停水', '課間', /營區停水/, 2], ['全班連坐', '課間', /誰准你自己/, 2], ['馬桶誰塞的', '課間', /馬桶誰塞/, 2], ['腸胃炎鄰兵', '課間', /抱著肚子/, 1], ['醫務所', '課間', /臉色發白/, 2], ['模仿班長', '課間', /學班長講話/, 1], ['雨天看影片', '課間', /改看影片/, 2], ['冰咖啡', '課間', /一罐冰咖啡/, 1], ['撿到識別證', '課間', /一張識別證/, 2], ['一陣絞痛', '課間', /一陣絞痛/, 2], ['灌水', '課間', /取水壺/, 1], ['借衛生紙', '課間', /^鄰兵小聲問/, 1], ['舉手報告', '課間', /看了你三秒|你又怎樣/, 1], ['圓鍬與草叢', '課間', /一把圓鍬/, 3],
    ['自由活動', '下課', /^下課，自由活動/, 1], ['先上個小號', '下課', /^先上個小號/, 1], ['又走到廁所門口', '下課', /^你又走到廁所/, 1], ['鈕扣不收', '下課', /^你掏了掏口袋/, 1], ['借十塊', '下課', /^「欸，借十塊/, 1], ['櫃子裡的老本', '下課', /^櫃子最裡面/, 1], ['躺三分鐘', '下課', /^躺下去，三分鐘/, 1], ['枕頭在睡覺', '下課', /枕頭在睡覺/, 1], ['獨家情報', '下課', /^「我跟你說，第/, 1], ['你聽說了嗎', '下課', /^「你聽說了嗎|^「欸，跟你講/, 1], ['我說的是昨天', '下課', /我說的是昨天/, 2], ['站住！', '下課', /^「站住！/, 1], ['剛好缺一個人', '下課', /^「剛好，缺/, 1], ['耳朵也塞住', '下課', /耳朵也塞住/, 1], ['夾著也能跑', '下課', /看了一下你的腿/, 1], ['折返給我看', '下課', /折返給我看/, 2], ['卡在門口', '下課', /卡在門口/, 1],
    ['擦好被搶走', '廁所', /^你被推開了/, 3], ['看海的約定', '廁所', /四隻腳/, 3], ['小便斗前的連長', '廁所', /^連長站在/, 1], ['別連的學弟', '廁所', /色識別證，/, 1], ['隔板上的頭', '廁所', /一顆頭/, 3], ['管制水電', '廁所', /^燈突然關/, 3], ['空襲', '廁所', /^一瓢水/, 3], ['幾連幾號', '廁所', /幾連幾號/, 3], ['掃把鎖門', '廁所', /^掃把卡/, 3], ['拉屎問卷', '廁所', /一張紙條/, 1], ['隔壁配音', '廁所', /開始配音/, 3], ['隔壁好臭', '廁所', /味道飄過來/, 2], ['伸進來的手', '廁所', /一隻手/, 2], ['宣導小卡', '廁所', /^門後貼著小卡/, 2], ['拖地的雨衣', '廁所', /下擺拖到地上/, 2], ['蟑螂', '廁所', /蟑螂/, 2], ['蚊子', '廁所', /^大腿被蚊子/, 3], ['S腰帶落水', '廁所', /S腰帶滑/, 3], ['無聲對峙', '廁所', /沒有聲音了/, 1], ['廁所泡麵', '廁所', /吃泡麵/, 2], ['門板文學', '廁所', /^門板/, 2], ['安官的關心', '廁所', /皮靴聲/, 3], ['腳麻', '廁所', /^腳麻/, 2], ['水花反彈', '廁所', /^噗通/, 1], ['輔導長開門', '廁所', /^門把一直/, 2], ['廁所大合唱', '廁所', /唱〈夜襲〉/, 3], ['叩、叩、叩', '廁所', /^叩、叩/, 2], ['催命敲門', '廁所', /有人在敲門/, 2], ['死結', '廁所', /死結/, 2], ['水位上升', '廁所', /^水位在/, 1], ['隔板下的善意', '廁所', /下面遞來/, 2], ['踹門', '廁所', /^砰！門/, 3],
    ['先鋒屁', '拉屎', /^噗(——|、)/, 1], ['羊咩咩', '拉屎', /^咚。/, 1], ['開閘', '拉屎', /^開閘|^還沒坐穩/, 2], ['縮回去', '拉屎', /^沒動靜。$|縮回去了/, 1], ['第二波', '拉屎', /^第二波|^還有！/, 2], ['卡住了', '拉屎', /^卡住了/, 1], ['感覺還有', '拉屎', /^感覺還有/, 1], ['抓時機', '拉屎', /^最後一截，抓/, 1], ['乾淨俐落', '拉屎', /^啵。/, 1], ['眼冒金星', '拉屎', /一片金星/, 2],
    ['童軍繩', '歸隊', /沒有東西可以綁/, 3], ['彎腰入列', '歸隊', /^隊伍還在整隊/, 1], ['三秒鐘', '歸隊', /在門口怎麼跟你說/, 2], ['拖著一條', '歸隊', /後面的人在笑/, 3], ['大便對決', '歸隊', /^對決時間/, 3], ['門沒關', '歸隊', /你門沒關/, 2], ['沒洗的手', '歸隊', /小饅頭/, 2], ['各退半步', '歸隊', /各退了半步/, 3], ['拉出來沒有', '歸隊', /拉出來沒有/, 2], ['事故原因：大號', '歸隊', /實到九十九/, 2],
    ['炸了廁所', '報應', /^你回頭看了一眼/, 2], ['唯一空的那間', '報應', /^晚上，肚子又痛/, 3], ['鞋底鑑識', '報應', /間，誰弄的/, 3], ['鄰兵背黑鍋', '報應', /^鄰兵被叫出去刷/, 3], ['浴廁班報到', '報應', /^「昨天炸廁所那個/, 2]];
  function score(g) {
    const S = g.stool, cl = (x, m) => Math.max(0, Math.min(m, Math.round(x))), mis = g.bad.reduce((s, x) => s + x[1], 0);
    if (g.end !== 'done') return { total: g.end === 'gone' ? 8 : g.end === 'none' ? 5 : 0, parts: null };
    const parts = [['拉屎量', cl(S.g / 230 * 25, 25), 25], ['舒適度', cl(25 - (PEN[g.dirt] + g.smell * 3) * (g.mint ? .5 : 1) - (g.rainy ? 2 : 0) - (g.strain ? 3 : 0) - (g.loud ? 2 : 0) - (g.bonus ? 0 : 2) - (S.k === 1 || S.k === 7 ? 8 : S.k === 2 || S.k === 6 ? 5 : 0) - ((g.part ?? 1) < 1 ? 6 : 0) - (g.over ? 4 : 0) - (g.hemo ? g.dab ? 3 : 6 : 0), 25), 25],
      ['乾淨度', cl(g.clean / 5, 20), 20], ['準時', cl(g.late ? 10 - g.late * 2.5 : g.win.off ? 17 : 20, 20), 20], ['平安無事', cl(10 - mis * 1.8 + g.good.length * 1.5, 10), 10]];
    return { total: Math.min(100, parts.reduce((s, p) => s + p[1], 0) + g.bonus), parts, bonus: g.bonus, fav: g.squat ? '蹲式' : '坐式' };
  }
  return { DT, WIN, NICK, TIER, EVENTS, CARD, mission, lead, high, SCHED, seg, World, deal, day, say, DIRT };
})();
if (typeof module !== 'undefined') module.exports = Day;
