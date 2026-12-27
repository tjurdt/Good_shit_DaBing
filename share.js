// 把結算畫成一張寬 1080 的圖，高度看今日大事和日記有幾行。手機開分享選單，電腦直接下載。
const Share = (() => {
  const INK = '#23241c', RED = '#a93125', MUTE = '#5c573f', KAI = '"LXGW WenKai TC","BiauKai","DFKai-SB","標楷體",serif', URL_TEXT = 'tjurdt.github.io/Good_shit_DaBing';
  const image = svg => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null);
    i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="840" font-family="\'Noto Sans TC\',\'PingFang TC\',\'Microsoft JhengHei\',sans-serif" ').replace('>', () => '>' + Art.defs)); });
  // d：{ svg, title, day, lead, nick, desc, tier, total, stamp, stool, top: [[時間, 大事]], page: 日記, re: 批示 }
  async function render(d) {
    const words = Object.values(d).filter(x => typeof x === 'string' && !x.startsWith('<')).join('') + d.top.flat().join('') + '今日大事大兵日記拉屎滿意度「」步兵連大便強' + d.total;
    try { await Promise.race([Promise.all([400, 700].map(w => document.fonts.load(`${w} 60px "LXGW WenKai TC"`, words))), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
    const c = document.createElement('canvas'); c.width = 1080; const x = c.getContext('2d');
    // 中文一個字一個字量，超過寬度就換行；行首不放標點
    const wrap = (t, size, max) => { x.font = `400 ${size}px ${KAI}`; const L = ['']; for (const ch of t) { const k = L.length - 1; if (x.measureText(L[k] + ch).width > max && !/[，。、：；！？」』）]/.test(ch)) L.push(ch); else L[k] += ch; } return L; };
    const top = d.top.map(([h, t]) => [h, wrap(t, 38, 740)]), page = d.page ? wrap(d.page, 40, 880) : [], re = d.re ? wrap(d.re, 34, 880) : [], topH = top.length ? 84 + top.reduce((s, a) => s + a[1].length * 50 + 10, 0) : 0, pageH = page.length ? 104 + page.length * 56 + re.length * 46 + 14 : 0;
    const H = c.height = 1350 + topH + pageH;
    const text = (t, X, Y, size, color = INK, align = 'left', w = 700, max = 960) => { x.fillStyle = color; x.textAlign = align; x.font = `${w} ${size}px ${KAI}`; x.fillText(t, X, Y, max); };
    x.fillStyle = '#efe6cb'; x.fillRect(0, 0, 1080, H);
    const im = await image(d.svg); if (im) x.drawImage(im, 0, 126, 1080, 588, 0, 0, 1080, 588);
    x.fillStyle = INK; x.fillRect(0, 588, 1080, 5);
    x.strokeStyle = INK; x.lineWidth = 4; x.strokeRect(40, 630, 1000, 610); x.lineWidth = 2; x.strokeRect(52, 642, 976, 586);
    text(d.title, 540, 724, 64, INK, 'center'); x.fillRect(90, 756, 900, 2);
    text(d.day, 90, 812, 34, MUTE, 'left', 400); text(d.lead, 90, 872, 38, MUTE, 'left', 400);
    text(`「${d.nick}」`, 62, 982, 106); x.font = `700 36px ${KAI}`; const tw = x.measureText(d.tier).width + 28; x.fillStyle = INK; x.fillRect(90, 1010, tw, 52); text(d.tier, 104, 1049, 36, '#fbf8ec'); text(d.desc + '。', 106 + tw, 1048, 40, INK, 'left', 400, 900 - tw);
    text(String(d.total), 90, 1192, 130); const w = x.measureText(String(d.total)).width; text('拉屎滿意度', 110 + w, 1188, 38, MUTE, 'left', 400);
    if (d.stool) text(d.stool, 110 + w, 1140, 34, MUTE, 'left', 400, 420);
    x.save(); x.translate(870, 1140); x.rotate(-.16); x.font = `700 84px ${KAI}`; const sw = x.measureText(d.stamp).width; x.strokeStyle = RED; x.lineWidth = 9; x.strokeRect(-sw / 2 - 24, -72, sw + 48, 112); text(d.stamp, 0, 14, 84, RED, 'center'); x.restore();
    let y = 1240;
    if (top.length) { y += 66; text('今日大事', 60, y, 42); x.fillStyle = INK; x.fillRect(250, y - 14, 770, 2); y += 18;
      for (const [h, L] of top) { L.forEach((l, i) => { y += 50; if (!i) text(h, 60, y, 38, RED); text(l, 180, y, 38, INK, 'left', 400, 840); }); y += 10; } }
    if (page.length) { y += 30; const y0 = y, h = pageH - 46; x.fillStyle = '#fbf8ec'; x.fillRect(40, y0, 1000, h); x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(40, y0, 1000, h); text('大兵日記', 90, y += 48, 34, MUTE);
      for (const l of page) { y += 56; text(l, 90, y, 40, '#34507a', 'left', 400, 900); x.fillStyle = '#cfc5a3'; x.fillRect(90, y + 13, 900, 2); }
      y += 8; for (const l of re) text(l, 990, y += 46, 34, RED, 'right', 400, 900); }
    text('步兵連大便強', 60, H - 42, 42); text(URL_TEXT, 1020, H - 44, 30, MUTE, 'right', 400, 600);
    return new Promise(r => c.toBlob(r, 'image/png'));
  }
  // 遊戲中的截圖。d：{ svg 或 board, clock, place, alert, title, text, joke, opts }
  async function shot(d) {
    const words = [d.clock, d.place, d.alert, d.title, d.text, d.joke, ...d.opts].join('') + '通報：步兵連大便強一二三四五六、';
    try { await Promise.race([Promise.all([400, 700].map(w => document.fonts.load(`${w} 60px "LXGW WenKai TC"`, words))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1080;
    const cut = (t, size, w, max) => { x.font = `${w} ${size}px ${KAI}`; const L = ['']; for (const ch of t) { const k = L.length - 1; if (x.measureText(L[k] + ch).width > max && !/[，。、：；！？」』）]/.test(ch)) L.push(ch); else L[k] += ch; } return t ? L : []; };
    const rows = [...cut(d.title, 64, 700, 920).map(t => [t, 64, 700, INK, 84]), [0, 14], ...cut(d.text, 42, 400, 920).map(t => [t, 42, 400, INK, 60]), ...(d.joke ? [[0, 10], ...cut(d.joke, 38, 400, 920).map(t => [t, 38, 400, MUTE, 54])] : [])];
    const top = 120, ah = d.alert ? 84 : 0, body = rows.reduce((s, r) => s + (r[0] ? r[4] : r[1]), 0), H = c.height = top + 840 + ah + 40 + body + (d.opts.length ? 30 + d.opts.length * 84 : 0) + 130;
    const put = (t, X, Y, size, w = 700, color = INK, align = 'left', max = 960) => { x.font = `${w} ${size}px ${KAI}`; x.fillStyle = color; x.textAlign = align; x.fillText(t, X, Y, max); };
    x.fillStyle = '#efe6cb'; x.fillRect(0, 0, 1080, H); put(d.clock, 60, 86, 76); put(d.place, 1020, 80, 42, 400, INK, 'right', 640);
    if (d.board) { const s = 88, X = 540 - s * 4, Y = top + 420 - s * 4; x.fillStyle = '#fbf8ec'; x.fillRect(0, top, 1080, 840); x.strokeStyle = '#34507a'; x.lineWidth = 3; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(X, Y + i * s); x.lineTo(X + 8 * s, Y + i * s); x.moveTo(X + i * s, Y); x.lineTo(X + i * s, Y + 8 * s); x.stroke(); }
      d.board.A.forEach((v, i) => { if (!v) return; x.beginPath(); x.arc(X + i % 9 * s, Y + (i / 9 | 0) * s, 36, 0, 7); x.fillStyle = v === 1 ? INK : '#fbf8ec'; x.fill(); x.strokeStyle = INK; x.lineWidth = 5; x.stroke(); }); }
    else { const im = await image(d.svg); if (im) x.drawImage(im, 0, top, 1080, 840); }
    x.fillStyle = INK; x.fillRect(0, top - 5, 1080, 5); x.fillRect(0, top + 840, 1080, 5); let y = top + 840;
    if (ah) { x.fillStyle = RED; x.fillRect(0, y + 5, 1080, ah); put('通報：' + d.alert, 60, y + 62, 44, 700, '#fbf8ec'); y += ah; }
    y += 40; for (const r of rows) if (r[0]) { y += r[4]; put(r[0], 80, y - r[4] * .25, r[1], r[2], r[3]); } else y += r[1];
    if (d.opts.length) { y += 30; d.opts.forEach((o, i) => { x.fillStyle = '#fbf8ec'; x.fillRect(80, y, 920, 72); x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(80, y, 920, 72); put('一二三四五六'[i] + '、' + o, 110, y + 50, 40, 700, INK, 'left', 860); y += 84; }); }
    x.fillStyle = INK; x.fillRect(60, H - 92, 960, 2); put('步兵連大便強', 60, H - 36, 44); put(URL_TEXT, 1020, H - 38, 32, 400, MUTE, 'right', 600);
    return new Promise(r => c.toBlob(r, 'image/png'));
  }
  // 回傳 shared、saved 或 cancel
  async function send(blob, msg, name = '步兵連大便強.png') {
    const file = new File([blob], 'toilet.png', { type: 'image/png' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: msg }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancel'; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return 'saved';
  }
  return { render, shot, send };
})();
