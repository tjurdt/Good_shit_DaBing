// 每個場景都畫一次：不能丟錯、不能有 undefined 或 NaN。顏色好不好看還是要用瀏覽器看。
const D=require('../day.js'),A=require('../art.js'),bot=require('./bot.js');let bad=[],n=0;const ok=(k,f)=>{n++;let s;try{s=f()}catch(e){bad.push(k+' '+e.message);return}if(/undefined|NaN/.test(s))bad.push(k)};
const seen=new Map();for(let s=1;s<1500;s++){const c=D.deal(s*17),w=new D.World(c),g=D.day(c,w);let x=g.next(),k=0;while(!x.done&&k++<900){const q=x.value,o=w.scene;if(q.k=='run'&&q.btns&&q.btns[0]&&/草叢/.test(q.btns[0][0])&&Math.random()<.3){x=g.next(0);continue}if(o){const key=[o.type,o.d,o.a,o.v,o.q,o.n,o.state,o.squat,o.dirt,o.pon,o.lost,o.two,o.m,o.p,o.vip,o.hemo,o.x,o.re,o.bb,o.reek,o.on,o.z,o.mad,o.lit,o.far,o.ok,o.bald,(o.h||[]).length,o.who,o.k,o.b,o.wild,o.in,o.eat,o.gun,o.s,(o.d||[]).toString(),o.at,o.duo,o.got,o.hit,(o.miss||[]).length,o.tip].join();if(!seen.has(key)){seen.set(key,1);ok(key,()=>A.draw({...o},c.rain))}}
if(q.stool)ok('poop'+q.stool.k,()=>A.poop(q.stool,w.g.wild));const B=bot(q,w,D,Math.random,s%3);if(B){x=g.next(B.v);continue}if(q.k=='run'){while(w.t<q.to&&!(q.until&&q.until()))w.step();x=g.next()}else x=g.next((q.zones||q.dial)&&Math.random()<.9?200+(Math.random()*(q.rub?8:q.dial?31:5)|0):Math.random()*q.opts.length|0)}}
ok('card',()=>A.card('53032'));ok('defs',()=>A.defs);console.log('scenes',n,'bad',bad.length,[...new Set(bad)].slice(0,10));if(bad.length)process.exit(1);
// 頁面的 id 不能跟插畫定義撞名，不然 getElementById 會抓到圖案
{const ids=s=>[...s.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]),h=ids(require('fs').readFileSync(__dirname+'/../index.html','utf8')),a=new Set(ids(A.defs)),dup=h.filter((x,i)=>a.has(x)||h.indexOf(x)!==i);console.log('id clash',dup.length,dup);if(dup.length)process.exit(1)}

// 蓋在最上層的紋路不能攔住點擊，不然插畫上的按鈕點不到
if(!/url\(#grain\)" pointer-events="none"/.test(A.draw({type:'barber',on:'mark',z:[0,0,0,0,0]}))){console.log('grain 擋住點擊');process.exit(1)}
if(!/<g pointer-events="none"><g stroke="#[0-9a-f]+" stroke-width="1.200"/.test(A.draw({type:'map',at:'front'},1))){console.log('雨擋住點擊');process.exit(1)}
