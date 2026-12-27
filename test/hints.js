// 固定亂數，結果才不會這次過、下次不過
let z=20260101;const rnd=()=>{z=Math.imul(z^z>>>15,z|1)+0x6d2b79f5|0;let t=Math.imul(z^z>>>7,z|61);return((t^t>>>14)>>>0)/4294967296};
const D=require('../day.js'),J=require('../jokes.js'),bot=require('./bot.js');const M=new Map(),seen=new Set();let blank=0;
for(let s=1;s<4000;s++){const c=D.deal(s*13),w=(c.days=1+s%9,c.debt=s%5==0,c.item=['','paper','mint','wet','sugar'][s%5],new D.World(c)),g=D.day(c,w);let x=g.next(),k=0;while(!x.done&&k++<900){const q=x.value;D.EVENTS.forEach(e=>e[2].test(q.title)&&seen.add(e[0]));if(q.push&&s%7==0)w.me.loud=1;const os=q.opts||q.btns||[];
if(!/精神答數|槍號！/.test(q.title))for(const o of os){if(!o[0])blank++;const h=J.hint(o,q)||(J.quiet(o[0])?'（刻意留白）':'');const key=o[0].replace(/[0-9]+/g,'#');if(!M.has(key)||!h)M.set(key,(o[1]||'-')+' => '+h)}
const B=bot(q,w,D,rnd,s%3);if(B){x=g.next(B.v);continue}
if(q.aim){const near=()=>{const i=Math.min(q.aim.p.length-2,Math.round((w.t-q.aim.t)/D.DT)),[a,b]=[q.aim.p[i],q.aim.p[i+1]];return Math.hypot((a[0]+b[0])/2,(a[1]+b[1])/2)<1};const good=s%5&&rnd()<.8;while(w.t<q.to&&!(good&&near()))w.step();x=g.next(w.t<q.to?0:undefined)}else if(q.k=='run'){while(w.t<q.to&&!(q.until&&q.until()))w.step();x=g.next(q.btns&&q.btns.length&&rnd()<(/草叢/.test(q.btns[0][0])?.5:.06)?0:undefined)}else x=g.next(q.board?0:q.rub?(s%4?200+(rnd()*8|0):rnd()<.1?0:200+(rnd()*8|0)):(q.zones||q.dial)&&rnd()<.9?200+(rnd()*(q.dial?31:5)|0):rnd()*q.opts.length|0)}}
const miss=D.EVENTS.filter(e=>!seen.has(e[0])).map(e=>e[0]);console.log('events',seen.size+'/'+D.EVENTS.length,'沒遇到',miss.join('、'));if(miss.length)process.exitCode=1;
const odd=[...D.EVENTS.filter(e=>![1,2,3].includes(e[3])),...D.NICK.filter(n=>!D.TIER[n[3]])].map(x=>x[0]);console.log('沒分級',odd.length,odd.join('、'));if(odd.length)process.exitCode=1;
console.log('blank',blank,'空',[...M].filter(([k,v])=>/=> $/.test(v)).map(x=>x[0]).join('；'));
if(blank||[...M.values()].some(v=>/=> $/.test(v)))process.exit(1);
