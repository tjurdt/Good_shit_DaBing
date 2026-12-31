const D=require('../day.js'),bot=require('./bot.js');
function play(seed,pol){const c=D.deal(seed),w=new D.World(c),g=D.day(c,w);let x=g.next(),n=0,asks=0;const ti=new Set();
 while(!x.done){if(++n>4000)throw new Error('loop '+seed+' t='+w.t+' '+JSON.stringify(x.value));const q=x.value;
  const B=bot(q,w,D,Math.random,pol===smart);if(B){x=g.next(B.v);continue}
  if(q.k=='run'){if(!(q.to>w.t-30))throw new Error('back '+seed+JSON.stringify(q));while(w.t<q.to&&!(q.until&&q.until()))w.step();x=g.next(pol.btn&&q.btns?.length&&Math.random()<pol.btn?Math.random()*q.btns.length|0:undefined)}
  else{asks++;ti.add(q.title);if(!q.opts.length)throw new Error('noopts');x=g.next(pol.f(q,w,c))}}
 return {w,c,asks,...x.value,end:w.g.end,ti}}
const rnd={btn:.1,f:(q,w)=>w.scene.type==='map'&&q.zones?200+(Math.random()*5|0):Math.random()*q.opts.length|0};
const lab=(q,re)=>q.opts.findIndex(o=>re.test(o[0]));
const smart={f:(q,w)=>{let i;if(q.ans!=null)return q.ans;if(q.rub)return 200+(Math.random()*8|0);if(w.scene.type==='map'&&q.zones)return w.t>=w.me.urge&&w.lim-1-w.t>=(w.g.runny?w.me.dur*.6:w.me.base)+2?200:0;if(q.zones)return 200;if((i=lab(q,/先不要抽/))>=0&&w.t>=w.me.urge)return i;if((i=lab(q,/衝了/))>=0)return w.lim-1-w.t>=(w.g.runny?w.me.dur*.6:w.me.base)+2?i:1;
 if(q.doors){const a=lab(q,/就這間/);if(a>=0&&(w.scene.state<=2&&(w.scene.state<2||w.lim-w.t<w.me.base+5)||w.lim-w.t<w.me.base+3))return a;return w.queue.length>1&&a<0?lab(q,/排隊|等空位/):lab(q,/下一間/)}
 if((i=lab(q,/再擦|第一張/))>=0&&!/白的|乾淨了，/.test(q.title))return i;if((i=lab(q,/穿褲子/))>=0)return i;if((i=lab(q,/忍住不買/))>=0)return i;if((i=lab(q,/舉手轉診/))>=0)return w.g.ill?i:0;return 0}};
const all=new Set();for(const [n,p] of [['rand',rnd],['smart',smart]]){const E={},T=[];let s=0,a=0,N=1500,h=Array(11).fill(0),late=0;for(let i=1;i<=N;i++){const r=play(i*7919,p);E[r.end]=(E[r.end]||0)+1;if(r.end=='done'){s+=r.total;late+=r.w.g.late>0}h[Math.floor(r.total/10)]++;a+=r.asks;r.ti.forEach(x=>all.add(x))}
 console.log(n,E,'avg done',(s/E.done).toFixed(0),'late',late,'asks',(a/N).toFixed(1),h.join(' '))}
console.log(all.size);
const r=play(12345,smart);console.log(r.c,r.w.g.log.map(l=>(l[0]/60|0)+':'+Math.floor(l[0]%60)+' '+l[1]).join('\n'),r.total,r.parts,r.w.g.stool);
{let N=3000,d=0,f=0,p=0,b=0;for(let i=1;i<=N;i++){const r=play(i*104729,smart);if(r.end!='done')continue;d++;const x=r.w.g.log.map(l=>l[1]).join();f+=/夾斷/.test(x);b+=r.w.g.bonus>0;p+=/偷看的鄰兵|被關燈|潑水|鄰兵喊了|假扮|真的班長|掃把|紙條|問卷|配音/.test(x)}console.log('done',d,'cut',(f/d).toFixed(3),'prank',(p/d).toFixed(3),'bonus',(b/d).toFixed(2))}
