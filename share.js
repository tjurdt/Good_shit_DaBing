// 把結算畫成一張 1080×1350 的圖。手機開分享選單，電腦直接下載。
const Share = (() => {
  const INK = '#23241c', RED = '#a93125', MUTE = '#5c573f', KAI = '"LXGW WenKai TC","BiauKai","DFKai-SB","標楷體",serif', URL_TEXT = 'tjurdt.github.io/Good_shit_DaBing';
  const image = svg => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null);
    i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="840" ').replace('>', () => '>' + Art.defs)); });
  // d：{ svg, title, day, nick, desc, total, stamp, stool }
  async function render(d) {
    const words = Object.values(d).filter(x => typeof x === 'string' && !x.startsWith('<')).join('') + '從今天起全連叫你拉屎滿意度「」忍住還是衝了' + d.total;
    try { await Promise.race([Promise.all([400, 700].map(w => document.fonts.load(`${w} 60px "LXGW WenKai TC"`, words))), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
    const text = (t, X, Y, size, color = INK, align = 'left', w = 700, max = 960) => { x.fillStyle = color; x.textAlign = align; x.font = `${w} ${size}px ${KAI}`; x.fillText(t, X, Y, max); };
    x.fillStyle = '#efe6cb'; x.fillRect(0, 0, 1080, 1350);
    const im = await image(d.svg); if (im) x.drawImage(im, 0, 126, 1080, 588, 0, 0, 1080, 588);
    x.fillStyle = INK; x.fillRect(0, 588, 1080, 5);
    x.strokeStyle = INK; x.lineWidth = 4; x.strokeRect(40, 630, 1000, 610); x.lineWidth = 2; x.strokeRect(52, 642, 976, 586);
    text(d.title, 540, 724, 64, INK, 'center'); x.fillRect(90, 756, 900, 2);
    text(d.day, 90, 812, 34, MUTE, 'left', 400); text('從今天起，全連叫你', 90, 872, 38, MUTE, 'left', 400);
    text(`「${d.nick}」`, 62, 982, 106); text(d.desc + '。', 90, 1048, 40, INK, 'left', 400, 900);
    text(String(d.total), 90, 1192, 130); const w = x.measureText(String(d.total)).width; text('拉屎滿意度', 110 + w, 1188, 38, MUTE, 'left', 400);
    if (d.stool) text(d.stool, 110 + w, 1140, 34, MUTE, 'left', 400, 420);
    x.save(); x.translate(870, 1140); x.rotate(-.16); x.font = `700 84px ${KAI}`; const sw = x.measureText(d.stamp).width; x.strokeStyle = RED; x.lineWidth = 9; x.strokeRect(-sw / 2 - 24, -72, sw + 48, 112); text(d.stamp, 0, 14, 84, RED, 'center'); x.restore();
    text('忍住還是衝了', 60, 1308, 42); text(URL_TEXT, 1020, 1306, 30, MUTE, 'right', 400, 600);
    return new Promise(r => c.toBlob(r, 'image/png'));
  }
  async function send(blob, msg) {
    const file = new File([blob], 'toilet.png', { type: 'image/png' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: msg }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '忍住還是衝了.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  return { render, send };
})();
