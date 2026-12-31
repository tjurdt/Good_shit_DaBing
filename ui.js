// 介面：把 Day.day() 吐出來的請求畫成畫面，再把玩家的選擇餵回去。
{
  const $ = i => document.getElementById(i), pad = n => String(n).padStart(2, '0'), hm = t => { t = Math.floor(t); return pad(t / 60 | 0) + ':' + pad(t % 60); };
  const store = { get(k) { try { return localStorage[k]; } catch (e) {} }, set(k, v) { try { localStorage[k] = v; } catch (e) {} } };
  const json = k => { try { return JSON.parse(store.get(k) || 'null'); } catch (e) { return null; } };
  const esc = x => x.replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';'), CN = '一二三四五六七八九十';
  $('defs').innerHTML = Art.defs;
  let C, W, G, Q = null, last = 0, acc = 0, sig = null, born = 0, shown = 0, held = false, level = 0, rang = false;
  let mode = 'free'; // free：一般；retry：同一天重來，不計紀錄；daily：每日一屎
  let card = null, cardMsg = '';
  const rec = Object.assign({ n: 0, sum: 0, best: 0, days: 2, nick: [], ev: [], gr: '' }, json('gosh2')); rec.xp ??= 0; // 戰功只從每日一屎來
  // 金色是每日一屎拿到的，灰色是練習拿到的。ev、nick 是全部，ge、gn 是其中金色的
  rec.ge ??= []; if (!rec.gn) rec.gn = [json('goshday')?.nick].filter(x => rec.nick.includes(x));
  const pics = Object.assign({ e: {}, n: {} }, json('goshpic')), keepPic = () => store.set('goshpic', JSON.stringify(pics));
  // 馬桶軍階：[戰功, 軍階]。口袋小道具：[代號, 名稱, 需要幾點戰功]
  const RANK = [[0, '二等兵'], [150, '一等兵'], [400, '上等兵'], [800, '下士'], [1400, '中士'], [2200, '上士'], [3200, '士官長'], [4500, '大便強']], rankOf = p => RANK.findLastIndex(x => p >= x[0]);
  const ITEMS = [['paper', '衛生紙，多三張', 0], ['mint', '薄荷棒，比較不怕臭', 150], ['wet', '濕紙巾，擦得乾淨', 400], ['sugar', '黑糖，多憋半小時', 800]];
  const tag = k => `<i class="tier t${k}">${Day.TIER[k]}</i>`, stars = n => { const e = Day.EVENTS.find(x => x[0] === n); return '★'.repeat(e ? e[3] : 1); }; // 綽號的褒貶、事件的星等
  const show = k => { for (const i of ['intro', 'guide', 'game', 'over']) $(i).hidden = i !== k; scrollTo(0, 0); };
  const idOf = c => (c.co === '二' ? '52' : '53') + String(c.no).padStart(3, '0');

  // ───── 每日一屎：台灣時間同一天，全部人同一組條件 ─────
  const today = () => new Date(Date.now() + 288e5).toISOString().slice(0, 10), dayName = d => `${+d.slice(5, 7)}/${+d.slice(8)}`;
  const daily = () => { const x = json('goshday'); return x && x.d === today() ? x : null; };

  // 首頁有兩面：今天的每日一屎（還沒玩時）、自由練習
  let view = ''; const saved = () => { const x = json('goshrun'); return x && x.v === 7 && x.d === today() && !daily() ? x.t : null; }; // v：day.js 的選項順序大改就加一，舊的帶子不能重播
  function intro(v) {
    const d = daily(); view = d ? 'free' : v || 'daily';
    if (view === 'daily') { C = Day.deal(+today().replace(/-/g, '')); C.daily = today(); } else { C = Day.deal(1 + (Math.random() * 1e9 | 0)); C.days = rec.days || 2; } Art.setOwn(rec.gr || ''); $('cover').innerHTML = Art.card(idOf(C));
    C.debt = !!rec.debt && view === 'free'; C.hate = view === 'free' ? rec.hate || 0 : 0; const got0 = ITEMS.filter(x => rec.xp >= x[2]), keep = store.get('goshitem'); C.job = Day.mission(C);
    const items = [`${C.days < 2 ? '台端昨天才拉過' : `台端已 ${C.days} 天沒大`}，研判為${C.kind}，${C.note}。`, `隨身衛生紙 ${C.paper} 張，用完不補。${C.smoke ? '菸一包，沒有火。' : ''}`, `今日${C.plan}${C.gun ? '' : '，不用取槍'}${C.rain ? '，有雨' : ''}。`, `附帶任務：${C.job[0]}。`]; if (C.debt) items.push('昨日廁所遭炸，班長仍在追查。');
    $('doc').innerHTML = `<dt>受文者：</dt><dd>${C.co}連${Day.say(C.no)}</dd><dt>主　旨：</dt><dd>今日內順利拉出來，請查照。</dd><dt>說　明：</dt><dd></dd><dd style="grid-column:1/-1"><ol>${items.map((x, i) => `<li><span>${CN[i]}、</span><span>${x}</span></li>`).join('')}</ol></dd>`;
    $('item').innerHTML = ITEMS.map(x => got0.includes(x) ? `<option value="${x[0]}">${x[1]}</option>` : `<option disabled>${RANK[rankOf(x[2])][1]}才有</option>`).join(''); $('item').value = got0.some(x => x[0] === keep) ? keep : 'paper';
    $('bag').hidden = view === 'daily'; const k = rankOf(rec.xp), nx = RANK[k + 1]; $('rank').innerHTML = `<b>${RANK[k][1]}</b><div><i style="width:${nx ? (rec.xp - RANK[k][0]) / (nx[0] - RANK[k][0]) * 100 : 100}%"></i></div><span>${nx ? `再 ${nx[0] - rec.xp} 點升${nx[1]}` : '全連最強'}</span>`;
    const run = view === 'daily' && saved(); $('start').innerHTML = view === 'daily' ? `每日一屎 ${dayName(today())}<small>${run ? '接著玩剛剛那一天' : '今天只能玩一次，算戰功'}</small>` : '部隊起床！<small>自由練習，不算戰功</small>';
    $('redeal').textContent = view === 'daily' ? '自由練習' : '換一天'; $('daily').hidden = view === 'daily'; $('daily').disabled = !!d; $('daily').textContent = d ? `今天的每日一屎：${d.total} 分，明天再來` : `回到每日一屎 ${dayName(today())}`;
    $('rec').textContent = rec.n ? `已過 ${rec.n} 天，平均滿意度 ${Math.round(rec.sum / rec.n)}，最高 ${rec.best}。` : ''; $('rec').hidden = !rec.n;
    const got = Day.NICK.filter(n => rec.nick.includes(n[0])).length; $('nt').textContent = `綽號臂章 ${got}／${Day.NICK.length}${rec.gn.length ? `，金色 ${rec.gn.length}` : ''}`; $('bn').lastElementChild.textContent = `${got}／${Day.NICK.length}`;
    $('patches').innerHTML = Day.TIER.map((t, k) => { const L = Day.NICK.filter(n => n[3] === k); return `<h3>${tag(k)} ${L.filter(n => rec.nick.includes(n[0])).length}／${L.length}</h3><ul>` + L.map(n => rec.nick.includes(n[0]) ? `<li><button data-n="${n[0]}" class="${rec.gn.includes(n[0]) ? 'gold' : ''}">${n[0]}</button></li>` : `<li class="no" aria-label="還沒拿到">${'？'.repeat(n[0].length)}</li>`).join('') + '</ul>'; }).join('');
    const E = Day.EVENTS, seen = E.filter(e => rec.ev.includes(e[0])).length; $('et').textContent = `事件圖鑑 ${seen}／${E.length}${rec.ge.length ? `，金色 ${rec.ge.length}` : ''}`; $('be').lastElementChild.textContent = `${seen}／${E.length}`;
    $('evlist').innerHTML = KEY + `<p class="key">${['常見', '少見', '稀有'].map((x, i) => { const L = E.filter(e => e[3] === i + 1); return `<span><b class="star">${'★'.repeat(i + 1)}</b> ${x} ${L.filter(e => rec.ev.includes(e[0])).length}／${L.length}</span>`; }).join('')}</p>` + [...new Set(E.map(e => e[1]))].map(k => { const L = E.filter(e => e[1] === k).sort((a, b) => a[3] - b[3]); return `<h3>${k} ${L.filter(e => rec.ev.includes(e[0])).length}／${L.length}</h3><p>${L.map(e => rec.ev.includes(e[0]) ? `<button data-e="${e[0]}" class="${rec.ge.includes(e[0]) ? 'gold' : ''}">${e[0]}<b class="star">${'★'.repeat(e[3])}</b></button>` : `<span>？？？<b class="star">${'★'.repeat(e[3])}</b></span>`).join('')}</p>`; }).join('');
    show('intro');
  }
  // 圖鑑：點下去看當時的畫面
  const KEY = '<p class="key"><span><i class="gold"></i>每日一屎拿到</span><span><i></i>自由練習拿到</span></p>';
  const peek = (k, n) => { const x = pics[k][n], gold = rec[k === 'e' ? 'ge' : 'gn'].includes(n), d = k === 'n' && Day.NICK.find(z => z[0] === n);
    $('pop').className = gold ? 'gold' : ''; $('pg').textContent = (gold ? '每日一屎' : '自由練習') + (x && x.d ? ' ' + dayName(x.d) : ''); $('pn').innerHTML = k === 'n' ? '「' + n + '」' + (d ? tag(d[3]) : '') : `${n} <b class="star">${stars(n)}</b>`;
    let svg = ''; try { svg = x ? (x.s.poop ? Art.poop(x.s.poop, x.s.wild, x.r) : Art.draw(x.s, x.r)).replace('id="pb"', '').replace('id="pt"', '') : ''; } catch (e) {} $('pp').innerHTML = svg; $('pp').hidden = !svg;
    $('pt1').innerHTML = (d ? d[1] + '。' : '') + (x && x.t && k === 'e' ? '<b>' + x.t + '</b> ' + (x.x || '') : ''); $('pt2').textContent = x ? (k === 'n' && x.t ? '那時候：' + x.t : '') : '這是以前拿到的，當時沒有留下照片。再遇到一次就會補上。'; $('pop').showModal(); };
  $('patches').onclick = $('evlist').onclick = e => { const b = e.target.closest('button'); if (b) b.dataset.n ? peek('n', b.dataset.n) : peek('e', b.dataset.e); };
  $('px').onclick = () => $('pop').close(); $('pop').onclick = e => { if (e.target === $('pop')) $('pop').close(); };
  // 重置：成績和收集歸零。聲音設定留著；goshday、goshrun 也留著，免得靠重置重玩每日一屎
  $('reset').onclick = () => { $('zn').textContent = `目前：${RANK[rankOf(rec.xp)][1]}，戰功 ${rec.xp} 點，綽號 ${rec.nick.length} 個，事件 ${rec.ev.length} 件，過了 ${rec.n} 天。`; $('zero').showModal(); };
  $('zx').onclick = () => $('zero').close(); $('zero').onclick = e => { if (e.target === $('zero')) $('zero').close(); };
  $('zy').onclick = () => { try { for (const k of ['gosh2', 'goshpic', 'goshitem', 'goshhelp']) localStorage.removeItem(k); } catch (e) {} location.reload(); };
  // 首頁三顆圖示：綽號、事件、重置。點視窗外面或叉叉關閉
  $('bn').onclick = () => $('nicks').showModal(); $('be').onclick = () => $('evs').showModal();
  for (const k of ['nicks', 'evs']) { $(k).querySelector('.x').onclick = () => $(k).close(); $(k).addEventListener('click', e => { if (e.target === $(k)) $(k).close(); }); }
  // 遊戲說明：第一次按開始時先看一次，之後從首頁隨時可看
  let after = null; const guide = then => { after = then; if (!$('g0').innerHTML) { const st = Array.from({ length: 15 }, () => ({})); $('g0').innerHTML = Art.draw({ type: 'yard', q: 5 }); $('g1').innerHTML = Art.draw({ type: 'hall', pos: 3, known: Array(15).fill(null), state: 0, st }); $('g2').innerHTML = Art.draw({ type: 'stall' }).replace('id="pb"', '').replace('id="pt"', ''); $('g3').innerHTML = Art.draw({ type: 'flag', p: .8 }); } $('law1').hidden = false; $('law2').hidden = true; show('guide'); };
  $('ready').onclick = () => { store.set('goshhelp', '2'); after(); }; $('gn').onclick = () => { $('law1').hidden = true; $('law2').hidden = false; scrollTo(0, 0); }; $('help').onclick = () => guide(() => show('intro'));
  // tape 記下每個選擇和中間走了幾步。每日一屎隨時存檔，重新整理就照帶子重播，接著玩
  let tape = []; const tick = () => { const l = W.me.loud ? 1 : 0, e = tape[tape.length - 1]; if (Array.isArray(e) && e[1] === l) e[0]++; else tape.push([1, l]); W.step(); };
  const replay = t => { for (const e of t) if (Array.isArray(e)) for (let i = 0; i < e[0]; i++) { W.me.loud = !!e[1]; W.step(); } else { const x = G.next(e < 0 ? undefined : e); if (x.done) throw 0; Q = x.value; watch(Q); } tape = t; acc = 0; shown = 0; held = false; born = performance.now(); ui(); };
  function begin(m) { mode = m; C.job ??= Day.mission(C); Art.setMe(idOf(C)); W = new Day.World(C); G = Day.day(C, W); sig = null; level = 0; rang = false; fresh = []; gilt = []; notes = []; note(); snaps = {}; tape = []; show('game'); const t = m === 'daily' && saved(); if (t) try { return replay(t); } catch (e) { W = new Day.World(C); G = Day.day(C, W); tape = []; snaps = {}; } feed(); }

  // 事件圖鑑：看畫面標題認事件
  let fresh = [], gilt = [], snaps = {};
  // 解鎖通知：一次一張，貼在插畫左上角，不擋點擊。排隊的多就換快一點
  let notes = [], noteT = 0; const note = () => { const x = notes.shift(), b = $('note'); clearTimeout(noteT); noteT = 0; b.hidden = !x; if (!x) return;
    const s = stars(x[0]); b.className = (x[1] ? 'gold ' : '') + (s.length > 2 ? 'rare' : ''); b.innerHTML = `<small>${x[2] ? '灰色變金色' : s.length > 2 ? '稀有事件解鎖！' : '新事件解鎖'}</small><b>${x[0]}</b><i class="star">${s}</i>`;
    if (s.length > 2) Snd.buzz([40, 50, 40, 50, 90]); noteT = setTimeout(note, notes.length ? 1200 : s.length > 2 ? 3200 : 2200); };
  const notify = (...x) => { notes.push(x); if (!noteT) note(); };
  const plain = x => String(x || '').replace(/<[^>]*>/g, ''), snap = q => { const s = W.scene || {}; return { s: { ...s, st: s.st && s.st.map(x => ({ squat: x.squat })) }, r: C.rain ? 1 : 0, t: plain(q.title), x: plain(q.text), d: today() }; };
  const spot = q => { let ch = 0; for (const e of Day.EVENTS) if (e[2].test(q.title)) { const n = e[0], gold = mode === 'daily' && !rec.ge.includes(n), had = rec.ev.includes(n); if (had && !gold && pics.e[n]) continue;
      if (!had) { rec.ev.push(n); fresh.push(n); notify(n, mode === 'daily'); } else if (gold) { gilt.push(n); notify(n, 1, 1); } if (gold) rec.ge.push(n); pics.e[n] = snap(q); ch = 1; } if (ch) { store.set('gosh2', JSON.stringify(rec)); keepPic(); } };
  // 綽號的照片：條件第一次成立的那個畫面。一開始就成立的不算，結算時改用成果圖
  const watch = q => { const start = !snaps['']; snaps[''] = 1; for (const z of Day.NICK) if (!(z[0] in snaps)) { let y = false; try { y = z[2](W.g); } catch (e) {} if (y) snaps[z[0]] = start ? null : snap(q); } };
  function feed(v) {
    if (v != null && Q) { const o = (Q.opts || Q.btns || [])[v], n = o ? o[0] : ''; if (/放個屁|不管了|用力！|蓋過去/.test(n) || Q.clench) Snd.play('fart'); else if (Q.aim) Snd.play(Q.aim.k === 'shot' ? 'shot' : Q.aim.snd || 'plop'); else if (Q.rub && v >= 200) Snd.play('scrub'); else if (Q.mash || Q.beat) Snd.buzz(15); else if (Q.zones && v >= 200) Snd.play('step'); else if (/按下沖水|再沖一次|提水沖/.test(n)) Snd.play('flush'); }
    tape.push(v ?? -1); if (mode === 'daily') store.set('goshrun', JSON.stringify({ d: C.daily, v: 7, t: tape })); const quick = q => q && (q.mash || q.beat), was = quick(Q), x = G.next(v); shown = 0; held = false; if (x.done) { Q = null; end(x.value); return; } Q = x.value; if (!was || !quick(Q)) { acc = 0; tock = -1; } born = performance.now() + (was && !quick(Q) ? 600 : 0); ui(); // 連點和打拍子不能把時間歸零；剛連點完要擋一下，免得多按的那幾下選到下一題
  }
  let tock = -1;
  const pickOpt = (q, i, wait = 250) => { if (Q === q && performance.now() - born > wait) feed(i); };

  let auto = store.get('goshauto') === '1';
  const live = q => q.k === 'run' && q.tap && !q.until && !(W.me.state === 'in' && W.scene.type === 'stall');
  const mark = () => { $('auto').textContent = '自動跳轉：' + (auto ? '開' : '關'); $('auto').setAttribute('aria-pressed', auto); $('snd').textContent = '聲音與震動：' + (Snd.on ? '開' : '關'); $('snd').setAttribute('aria-pressed', Snd.on); }; mark();
  $('auto').onclick = () => { auto = !auto; mark(); store.set('goshauto', auto ? '1' : '0'); };
  $('snd').onclick = () => { Snd.toggle(); mark(); };

  function ui() {
    const q = Q, pushing = q.push && $('act').querySelector('.press'); if (!q.push) W.me.loud = false;
    const o = q.k === 'ask' ? q.opts : q.btns || [], me = W.me, act = $('act');
    let jk = Jokes.line(q, W.place, (W.t - me.urge) / (me.limit - me.urge)); if (C.rain && /太陽/.test(jk) || q.mash || q.beat || q.rub || q.k === 'run' && q.zones) jk = ''; q.joke = jk;
    $('game').classList.toggle('still', !!q.still); $('game').classList.toggle('grip', !!q.clench); $('set').hidden = !!(q.still || q.clench);
    $('msg').innerHTML = (q.alert ? `<div class="alert">通報：${q.alert}</div>` : '') + (q.stool ? `<b class="t">${q.stool.half ? '上半場' : '今日'}成果：${q.stool.shape}，${q.stool.size}</b><dl class="st">${[['顏色', q.stool.col], ['量', `約 ${q.stool.g} 公克`], ['質地', `${q.stool.feel}（${q.stool.k} 型）`], [W.g.wild ? '落地' : '落水', `${q.stool.p.length} ${q.stool.k > 5 ? '波' : '次'}`]].map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('')}</dl>`
      : `<b class="t">${q.title}</b>${q.text || ''}${jk ? `<p class="jk">${jk}</p>` : ''}`);
    $('strip').innerHTML = $('goban').innerHTML = ''; $('pic').hidden = !!q.board; if (q.board) board(q);
    if (q.still) { act.className = ''; act.innerHTML = '<div class="hush">立正！不要碰螢幕</div>'; }
    else if (q.clench) clench(q, act);
    else if (q.mash || q.beat) pads(q, act);
    else if (q.dial) dial(q, act);
    else if (q.push) { if (!pushing) press(act); act.querySelector('.pose').lastElementChild.textContent = '現在：' + q.pose; }
    else if (q.aim) { act.className = ''; act.innerHTML = `<button class="hold"><span>${o[0][0]}</span></button>`; act.firstElementChild.onpointerdown = act.firstElementChild.onclick = () => pickOpt(q, 0); }
    else {
      const quiz = /精神答數|槍號！/.test(q.title), grid = q.doors || /多拿|再加/.test(q.title), solo = o.length === 1 && q.k === 'ask';
      act.className = grid ? 'g2' : solo || q.k === 'run' ? '' : 'li';
      act.innerHTML = o.map((z, i) => { const h = quiz ? z[1] : Jokes.hint(z, q); return `<button class="${solo && !q.zones ? 'go' : ''} ${o.length % 2 && i === o.length - 1 ? 'w' : ''}">${act.className === 'li' ? `<i aria-hidden="true">${CN[i]}、</i>` : ''}<span>${z[0]}</span>${h ? `<small>${h}</small>` : ''}</button>`; }).join('');
      [...act.children].forEach((b, i) => b.onclick = () => pickOpt(q, i));
      if (live(q)) { const b = document.createElement('button'); b.className = 'go w'; b.textContent = '繼續'; b.onclick = () => { if (Q !== q || performance.now() - born < 200) return; while (W.t < q.to) tick(); feed(); }; act.prepend(b); }
      if (q.doors) plan(q);
    }
    $('pic').classList.toggle('short', !!q.doors || q.k === 'ask' && o.length > 3);
    if (q.alert) { Snd.play('knock'); Snd.buzz([120, 60, 120]); }
    if (/哨音|哨子/.test(q.title)) Snd.play('whistle'); else if (/敲門|叩、叩|砰/.test(q.title)) { Snd.play('knock'); Snd.buzz([60, 80, 60]); } else if (W.scene && W.scene.type === 'sgt') Snd.buzz(60);
    gauge(q); draw(); $('rub').hidden = !q.rub; if (q.zones) zones(q); spot(q); watch(q); if (q.sfx) { Snd.play(q.sfx); Snd.buzz(q.sfx === 'plop' ? 40 : [30, 30, 60]); }
    if (q.pop) { const p = document.createElement('div'); p.className = 'pop'; p.setAttribute('aria-hidden', 'true'); p.textContent = q.pop; $('pic').append(p); setTimeout(() => p.remove(), 1400); }
  }
  // 五子棋：點格子回傳 200＋格號
  function board(q) {
    $('goban').innerHTML = q.board.A.map((c, i) => `<button class="${['', 'b', 'w'][c]} ${i === q.board.last ? 'last' : ''}" ${c || q.opts.length < 2 ? 'disabled' : ''} aria-label="第 ${(i / 9 | 0) + 1} 行第 ${i % 9 + 1} 格${['', '，黑', '，白'][c]}">${c ? '<i></i>' : ''}</button>`).join('');
    [...$('goban').children].forEach((b, i) => b.onclick = () => pickOpt(q, 200 + i, 120));
  }
  // 髮婆：點頭上的位置，回傳 200＋位置
  function zones(q) { $('pic').querySelectorAll('[data-z]').forEach(e => { e.onclick = () => pickOpt(q, 200 + +e.dataset.z, 80); e.onkeydown = k => { if (k.key === ' ' || k.key === 'Enter') { k.preventDefault(); e.onclick(); } }; }); }
  // 擦刷：在插畫上面蓋一層透明的板子接手指，滑進一塊 data-z 就回傳一次。插畫重畫也不會斷
  let rubZ = -1; const rubAt = e => { const q = Q; if (!q || !q.rub) return; const e2 = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest('[data-z]')).find(Boolean), z = e2 ? +e2.dataset.z : -1; if (z === rubZ) return; rubZ = z; if (z >= 0) { Snd.buzz(8); feed(200 + z); } };
  $('rub').onpointerdown = e => { rubZ = -1; try { $('rub').setPointerCapture(e.pointerId); } catch (x) {} rubAt(e); }; $('rub').onpointermove = e => { if (e.buttons || e.pointerType === 'touch') rubAt(e); };
  // 連點、打拍子：大按鈕，按下去就算，不用等放開。換畫面時按鈕不重建
  function pads(q, act) { const key = q.btns.map(b => b[0]).join(); if (act.dataset.pads === key && act.querySelector('.pad')) return; act.dataset.pads = key; act.className = q.btns.length > 1 ? 'g2' : ''; act.innerHTML = q.btns.map(b => `<button class="hold pad"><span>${b[0]}</span></button>`).join('');
    [...act.children].forEach((b, i) => { const go = () => { if (Q && (Q.mash || Q.beat)) feed(i); }; b.onpointerdown = go; b.oncontextmenu = e => e.preventDefault(); b.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); go(); } }; }); }
  // 拉桿：回傳 200＋第幾格
  function dial(q, act) { const D = q.dial, show = v => v.toLocaleString('en-US') + ' ' + D.unit; act.className = ''; act.innerHTML = `<div class="dial"><output>${show(D.val)}</output><input type="range" min="${D.min}" max="${D.max}" step="${D.step}" value="${D.val}" aria-label="${plain(q.title)}"></div><button class="go"><span>${q.opts[0][0]}</span></button>`; const [box, b] = act.children, [o, x] = box.children; x.oninput = () => { o.textContent = show(+x.value); }; b.onclick = () => pickOpt(q, 200 + Math.round((+x.value - D.min) / D.step)); }
  // 節奏條：拉屎時色塊從右邊滑過來，碰到黑線就是腸子在幫忙；收尾時是來回跑的指針
  const SPAN = 6, LINE = 18; // 條子上看得到幾分鐘、黑線在百分之幾
  function gauge(q) { const g = $('gauge'), k = q.push ? 'wave' : q.aim && q.aim.k === 'cut' ? 'cut' : q.beat ? 'beat' : q.mash ? 'mash' : ''; g.hidden = !k; if (k === 'beat' && g.className === k) [...g.querySelectorAll('i')].forEach((e, i) => e.className = ['', 'ok', 'no'][q.beat.hit[i]]); if (g.className === k) return; g.className = k; if (k === 'beat') { g.innerHTML = [...q.beat.s].map(x => `<i>${x}</i>`).join('') + '<b></b>'; return; } if (k === 'mash') { g.innerHTML = '<i></i><i></i><b></b>'; return; } g.innerHTML = k === 'wave' ? '<i></i><i></i><i></i><i></i><b></b>' : k ? '<i></i><i></i><b></b>' : ''; }
  function slide() { const q = Q, t = W.t + (q.k === 'run' ? Math.min(acc, Day.DT) : 0), g = $('gauge'), m = W.me;
    if (q.beat) { const B = q.beat; [...g.querySelectorAll('i')].forEach((e, i) => { e.style.left = LINE + (B.t + i - t) / SPAN * 100 + '%'; }); const k = Math.floor(t - B.t); if (k !== tock && k >= 0 && k < B.s.length) { tock = k; Snd.play('step'); } }
    if (q.mash) { const M = q.mash, f = Math.min(1, (t - M.t) / M.m); g.children[0].style.width = M.n / M.goal * 100 + '%'; g.children[1].style.width = (M.foe ? M.foe * f / M.goal : 1 - f) * 100 + '%'; g.children[1].className = M.foe ? 'foe' : 'time'; g.children[2].textContent = M.foe ? `你 ${M.n}　他 ${Math.floor(M.foe * f)}` : `${M.n} / ${M.goal}`; }
    if (q.push && m.wp) { const n = Math.floor((t - m.w0) / m.wp); [...g.children].slice(0, 4).forEach((e, i) => { e.style.left = LINE + (m.w0 + (n + i) * m.wp - t) / SPAN * 100 + '%'; e.style.width = 125 / SPAN + '%'; });
      const b = $('act').querySelector('.press'), on = W.wave(t), s = m.loud ? on ? '嗯——！' : '白用力，快放開' : on ? '就是現在，按住！' : '等它來，先放開'; if (b) { b.classList.toggle('now', on); if (b.firstElementChild.textContent !== s) b.firstElementChild.textContent = s; } }
    if (q.aim) { const P = q.aim.p, f = (t - q.aim.t) / Day.DT, i = Math.max(0, Math.min(P.length - 2, Math.floor(f))), k = Math.min(1, f - i), [x, y] = [0, 1].map(j => P[i][j] + (P[i + 1][j] - P[i][j]) * k); if (q.aim.k === 'cut') g.lastElementChild.style.left = 50 + x * 9.500 + '%'; else if ($('sight')) $('sight').setAttribute('transform', `translate(${(180 + x * 15).toFixed(1)} ${(134 + y * 15).toFixed(1)})`); } }
  // 廁所平面圖：上排 1～8，下排 9～15，中間是走廊
  function plan(q) {
    const s = W.scene, cell = (k, i) => `<button class="${i < 8 ? 'up' : 'dn'} ${i === s.pos ? 'cur' : k == null ? '' : typeof k === 'number' ? 'ok' : 'off'}" ${i === s.pos ? 'disabled' : ''} aria-label="第 ${i + 1} 間">${i + 1}<small>${i === s.pos ? '你' : k == null ? i === s.tip ? '聽說' : '？' : k === 'busy' ? '有人' : k === 'dead' ? '壞' : k === 'shut' ? '封' : (W.st[i].squat ? '蹲' : '坐') + ['淨', '水', '尿', '髒', '炸', '炸', '爆'][k]}</small></button>`;
    const c = s.known.map(cell); $('strip').innerHTML = c.slice(0, 8).join('') + '<p>走廊</p>' + c.slice(8).join('');
    $('strip').querySelectorAll('button').forEach((b, i) => b.onclick = () => pickOpt(q, 100 + i));
  }
  // 用力：按住 me.loud 就是 true。節拍換畫面時按鈕不重建，手指不用放開
  function press(act) {
    act.className = 'g2'; act.innerHTML = '<button class="hold press w"><span>按住用力</span><small>色塊碰到黑線再按</small></button><button class="pose"><span>換姿勢</span><small></small></button><button>提早收工</button>'; const [b, pose, stop] = act.children, set = v => { if (!Q || !Q.push) v = false; W.me.loud = v; b.classList.toggle('on', v); };
    b.onpointerdown = e => { try { b.setPointerCapture(e.pointerId); } catch (x) {} set(true); Snd.buzz(20); }; b.onpointerup = b.onpointercancel = b.onblur = () => set(false); b.oncontextmenu = e => e.preventDefault();
    b.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(true); } }; b.onkeyup = () => set(false);
    pose.onclick = () => { if (Q && Q.push) feed(2); };
    stop.onclick = () => { if (Q && Q.push) feed(0); };
  }
  // 夾緊：按住才會走時間，放開就漏
  function clench(q, act) {
    act.className = ''; act.innerHTML = '<button class="hold"><span>按住夾緊</span><small>放開就會漏</small></button>'; const b = act.firstElementChild;
    const down = e => { if (Q !== q || held) return; if (e.pointerId != null) try { b.setPointerCapture(e.pointerId); } catch (x) {} held = true; b.classList.add('on'); b.firstElementChild.textContent = '夾住……'; Snd.buzz(30); };
    const up = () => { if (Q === q && held) feed(0); };
    b.onpointerdown = down; b.onpointerup = b.onpointercancel = b.onblur = up; b.oncontextmenu = e => e.preventDefault();
    b.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); down(e); } }; b.onkeyup = e => { if (e.key === ' ' || e.key === 'Enter') up(); };
  }
  // 升旗：碰到螢幕或按鍵就算動了
  const moved = e => { if (Q && Q.still && !(e.type === 'keydown' && /^(Tab|Shift|Control|Alt|Meta)$/.test(e.key))) pickOpt(Q, 0, 500); };
  addEventListener('pointerdown', moved); addEventListener('keydown', moved);

  function draw() {
    const w = W, m = w.me, t = w.t, u = Math.max(0, (t - m.urge) / (m.limit - m.urge)), s = w.scene || { type: 'barrack' }, l = w.lim ? w.lim - 1 - t : null, did = w.g.stool;
    if (s.type === 'yard') s.q = s.q ?? w.queue.length;
    $('clock').textContent = hm(t); const nx = (W.sched || Day.SCHED).find(x => x[0] > t);
    $('place').innerHTML = (w.place || '') + (l == null ? (nx && !(w.t < w.g.trip) ? `<b>${hm(nx[0])} ${nx[1]}</b>` : '') : `<b class="${l < 3 ? 'warn' : ''}">${l > 0 ? `剩 ${Math.floor(l)} 分鐘` : '哨音已響！'}</b>`);
    if (l != null && l <= 0) { if (!rang) { rang = true; Snd.play('whistle'); } } else rang = false;
    $('tp').innerHTML = `衛生紙<b class="${w.g.paper < 2 ? 'warn' : ''}">${w.g.paper} 張</b>`;
    $('bar').style.width = (did ? 0 : Math.min(1, u) * 100) + '%'; $('bar').className = u >= .7 ? 'hot' : '';
    const lv = did ? 0 : u >= 1 ? 2 : u >= .7 ? 1 : 0; if (lv > level) Snd.buzz(lv === 2 ? [200, 80, 200] : 90); level = lv;
    const [a, b] = $('ut').children; a.textContent = did ? '一身輕' : u <= 0 ? '還沒有屎意' : u < .4 ? '有點感覺' : u < .7 ? '想拉' : u < 1 ? '快憋不住了' : '超過極限！'; b.textContent = !did && u > 0 && u < 1 ? `還能憋約 ${Math.max(5, Math.round((m.limit - t) / 10) * 10)} 分鐘` : '';
    if (sig !== s) { sig = s; $('pic').innerHTML = Art.draw(s, C.rain); }
    const strain = Q && Q.push ? Math.min(1, m.strain || 0) : 0; $('pic').style.setProperty('--s', strain); $('act').style.setProperty('--s', strain); $('pic').classList.toggle('push', !!(Q && Q.push && m.loud));
    if (Q && (Q.push || Q.aim || Q.beat || Q.mash)) slide();
    if ($('pb')) { const p = Math.min(1, m.prog / m.dur); $('pb').setAttribute('width', 128 * p); $('pt').textContent = Math.floor(p * 100) + '%'; }
  }

  // [最低分, 評語, 官章]
  const GR = [[88, '神清氣爽，全連第一', '嘉獎'], [74, '通體舒暢', '准假'], [60, '勉強交差', '已閱'], [42, '一言難盡', '再議'], [0, '一場慘劇', '退回']];
  const byStar = L => [...L].sort((a, b) => stars(b).length - stars(a).length).map(n => `<span class="nb">${n}<b class="star">${stars(n)}</b></span>`).join('、');
  function end(r) {
    const g = W.g, nk = Day.NICK.find(z => z[2](g)), s = g.stool, ok = g.end === 'done', real = mode !== 'retry', nw = real && !rec.nick.includes(nk[0]), up = mode === 'daily' && !rec.gn.includes(nk[0]), gr = GR.find(x => r.total >= x[0]);
    const done = ok && C.job[1](g), was = rankOf(rec.xp), won = mode === 'daily' ? r.total + (done ? 20 : 0) : 0;
    if (real) {
      rec.xp += won; rec.n++; rec.sum += r.total; rec.best = Math.max(rec.best, r.total); if (nw) rec.nick.push(nk[0]); if (up) rec.gn.push(nk[0]);
      if (nw || up || !pics.n[nk[0]]) { pics.n[nk[0]] = snaps[nk[0]] || { s: ok ? { poop: s, wild: g.wild ? 1 : 0 } : { type: g.end === 'pants' ? 'oops' : 'barrack' }, t: '', d: today() }; keepPic(); }
      if (mode === 'daily') { store.set('goshday', JSON.stringify({ d: C.daily, total: r.total, nick: nk[0] })); store.set('goshrun', ''); } else rec.days = g.end === 'gone' || g.end === 'none' ? Math.min(10, C.days + 1) : 1;
      if (mode === 'free') { rec.debt = g.debt ? 1 : 0; rec.hate = Math.min(3, g.hate / 2); } if (g.graf) { const z = { '寫「都是」': '都是', '畫一坨': '（一坨）', '簽上自己的號碼': idOf(C) + ' 到此一拉' }[g.graf]; if (z) rec.gr = z; } store.set('gosh2', JSON.stringify(rec));
    }
    const svg = ok ? Art.poop(s, g.wild, C.rain) : Art.draw(g.end === 'pants' ? { type: 'oops' } : { type: 'barrack' }), title = ok && r.total >= 74 ? '榮譽假單' : '檢討報告', stamp = ok ? gr[2] : '退回';
    $('opic').innerHTML = svg; $('ct').textContent = title; $('nk').textContent = `「${nk[0]}」`; const lead = Day.lead(g); $('lead').textContent = lead; $('newev').innerHTML = fresh.length ? `<b>新解鎖的事件${mode === 'daily' ? '（金色）' : '（灰色）'}：</b>${byStar(fresh)}。` : ''; if (gilt.length) $('newev').innerHTML += `${fresh.length ? '<br>' : ''}<b>灰色變金色：</b>${byStar(gilt)}。`; $('nd').innerHTML = tag(nk[3]) + nk[1] + '。'; $('tot').firstElementChild.textContent = r.total; $('stamp').textContent = stamp;
    $('ed').textContent = (ok ? gr[1] : { gone: '屎意消失以後，一直到熄燈都沒有再回來。', pants: '來不及了，拉在褲子上。', none: '熄燈了，一整天都沒拉到。' }[g.end]) + (nw ? `　拿到${up ? '金色' : ''}新綽號！` : up ? '　這個綽號變成金色了！' : '') + (real ? '' : '（重來不計入紀錄）');
    const now = rankOf(rec.xp), gift = ITEMS.find(x => x[2] && rankOf(x[2]) > was && rankOf(x[2]) <= now); $('job').innerHTML = `附帶任務「${C.job[0]}」：${done ? '完成' : '沒完成'}。` + (mode === 'daily' ? `戰功 +${won}。` : '練習不算戰功。') + (now > was ? `<br><b>升官！現在是${RANK[now][1]}。</b>${gift ? `口袋多了：${gift[1]}。` : ''}` : '') + (real && mode === 'free' && g.debt ? '<br>廁所的事還沒完，明天見。' : '');
    $('wit').textContent = g.wit ? `今天看過你出糗的人：${g.wit >= 200 ? '兩個連，兩百人' : g.wit >= 100 ? '全連一百人，一個都沒漏' : g.wit + ' 人'}` : '今天沒有人看到你出糗，恭喜。';
    $('parts').innerHTML = (r.parts || []).map(p => `<div class="pt"><span>${p[0]}</span><div><i style="width:${p[1] / p[2] * 100}%"></i></div><span>${p[1]}/${p[2]}</span></div>`).join('') + (r.bonus ? `<p><b>加分 +${r.bonus}</b>：用到你喜歡的${r.fav}馬桶。</p>` : '');
    $('ost').innerHTML = ok ? [['形狀', s.shape], ['顏色', s.col], ['量', `約 ${s.g} 公克`], ['擦了', g.used + ' 張'], [g.wild ? '落地' : '落水', `${s.p.length} ${s.k > 5 ? '波' : '次'}`]].map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('') : '';
    const uq = a => [...new Set(a)]; $('gb').innerHTML = [g.bad.length ? '<b>今天的意外：</b>' + uq(g.bad.map(x => x[0])).join('、') + '。' : '', g.good.length ? '<b>今天的好事：</b>' + uq(g.good).join('、') + '。' : ''].filter(Boolean).join('<br>');
    const top = Day.high(g, 4), pg = g.page; $('page').hidden = !pg; if (pg) { $('page').firstElementChild.textContent = pg.text; $('page').lastElementChild.textContent = '輔導長：' + pg.re; }
    $('log').innerHTML = g.log.map(x => `<li class="${top.includes(x) ? 'hot' : ''}"><time>${hm(x[0])}</time><span>${x[1]}</span></li>`).join('');
    // 先把圖畫好：iPhone 的分享選單必須在點下去的當下馬上打開
    const day = C.daily ? `每日一屎 ${dayName(C.daily)}` : `${C.co}連${Day.say(C.no)}　${C.plan}`; cardMsg = `${day}：${title}，${r.total} 分，綽號「${nk[0]}」（${Day.TIER[nk[3]]}）。\nhttps://tjurdt.github.io/Good_shit_DaBing/`;
    const job = card = Share.render({ svg, title, day, lead, nick: nk[0], desc: nk[1], tier: Day.TIER[nk[3]], total: r.total, stamp, stool: ok ? `${s.shape}，約 ${s.g} 公克` : '', top: top.map(x => [hm(x[0]), x[1].replace(/。$/, '')]), page: pg ? pg.text : '', re: pg ? '輔導長：' + pg.re : '' }).catch(() => null);
    $('share').disabled = true; $('share').textContent = '圖片準備中'; job.then(b => { if (card !== job) return; card = b; $('share').disabled = !b; $('share').textContent = b ? (matchMedia('(pointer:coarse)').matches ? '分享成績' : '存成圖片') : '這台不能存圖'; });
    $('retry').hidden = mode === 'daily'; show('over');
  }
  // 截圖分享：把現在的畫面排成一張圖。做圖的時候時間暫停
  let shooting = false, toastT = 0; const toast = t => { $('toast').textContent = t; clearTimeout(toastT); toastT = setTimeout(() => $('toast').textContent = '', 2200); };
  async function shoot() { const q = Q; if (!q || shooting || q.still || q.clench || $('game').hidden) return; shooting = true; $('cam').disabled = true; Snd.buzz(30);
    try { const s = q.stool, title = s ? `${s.half ? '上半場' : '今日'}成果：${s.shape}，${s.size}` : plain(q.title), sv = $('pic').querySelector('svg');
      const b = await Share.shot({ svg: q.board || !sv ? '' : sv.outerHTML, board: q.board, clock: hm(W.t), place: plain(W.place), alert: q.alert || '', title, text: s ? `約 ${s.g} 公克，${s.col}，${s.feel}` : plain(q.text), joke: q.joke || '', opts: q.k === 'ask' && q.opts.length > 1 && !q.board && !q.doors ? q.opts.map(o => plain(o[0])) : [] });
      const r = b ? await Share.send(b, `${hm(W.t)}，${title}　步兵連大便強 https://tjurdt.github.io/Good_shit_DaBing/`, '步兵連大便強-' + hm(W.t).replace(':', '') + '.png') : 'fail'; if (r === 'saved') toast('圖片存好了'); if (r === 'fail') toast('這台不能存圖'); } catch (e) { toast('這台不能存圖'); }
    shooting = false; $('cam').disabled = false; }
  $('cam').onclick = shoot; addEventListener('keydown', e => { if (/^s$/i.test(e.key) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('dialog[open]')) shoot(); });
  function loop(n) {
    requestAnimationFrame(loop); const dt = last ? Math.min(.1, (n - last) / 1000) : 0; last = n; const q = Q; if (shooting || !q || q.k !== 'run' || q.clench && !held) return;
    acc += dt * q.speed; while (acc >= Day.DT && W.t < q.to && !(q.until && q.until())) { acc -= Day.DT; tick(); }
    shown += dt; if (W.t >= q.to || q.until && q.until()) { draw(); if (live(q) && (!auto || shown < 1.2 + (q.title + q.text + (q.joke || '')).length * .05)) { acc = 0; return; } feed(); return; } draw();
  }
  $('start').onclick = () => { if (view === 'daily') { if (C.daily !== today() || daily()) return intro(); begin('daily'); } else { C.item = $('item').value; begin('free'); } }; $('item').onchange = () => store.set('goshitem', $('item').value); $('daily').onclick = () => intro('daily'); $('retry').onclick = () => begin('retry'); $('redeal').onclick = $('again').onclick = () => intro('free');
  $('share').onclick = () => { if (card instanceof Blob) Share.send(card, cardMsg); };
  intro(); if (store.get('goshhelp') !== '2') guide(() => show('intro')); requestAnimationFrame(loop); /*T*/
}
