// 把結算畫成一張寬 1080 的圖，高度看今日大事和日記有幾行。手機開分享選單，電腦直接下載。
const Share = (() => {
  const INK = '#23241c', RED = '#a93125', MUTE = '#5c573f', KAI = '"LXGW WenKai TC","BiauKai","DFKai-SB","標楷體",serif', URL_TEXT = 'tjurdt.github.io/Good_shit_DaBing';
  const image = svg => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null);
    i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="840" ').replace('>', () => '>' + Art.defs)); });
  // d：{ svg, title, day, lead, nick, desc, total, stamp, stool, top: [[時間, 大事]], page: 日記, re: 批示 }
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
    text(`「${d.nick}」`, 62, 982, 106); text(d.desc + '。', 90, 1048, 40, INK, 'left', 400, 900);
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
  async function send(blob, msg) {
    const file = new File([blob], 'toilet.png', { type: 'image/png' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: msg }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '步兵連大便強.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  return { render, send };
})();
