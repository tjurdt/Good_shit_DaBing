const D=require('../day.js'),J=require('../jokes.js');const M=new Map();let blank=0;
for(let s=1;s<3000;s++){const c=D.deal(s*13),w=new D.World(c),g=D.day(c,w);let x=g.next(),k=0;while(!x.done&&k++<400){const q=x.value;const os=q.opts||q.btns||[];
if(!/精神答數|槍號！/.test(q.title))for(const o of os){if(!o[0])blank++;const h=J.hint(o,q)||(J.quiet(o[0])?'（刻意留白）':'');const key=o[0].replace(/[0-9]+/g,'#');if(!M.has(key)||!h)M.set(key,(o[1]||'-')+' => '+h)}
if(q.k=='run'){while(w.t<q.to&&!(q.until&&q.until()))w.step();x=g.next(q.btns&&q.btns.length&&Math.random()<.06?0:undefined)}else x=g.next(Math.random()*q.opts.length|0)}}
console.log('blank',blank,'空',[...M].filter(([k,v])=>/=> $/.test(v)).map(x=>x[0]).join('；'));
if(blank||[...M.values()].some(v=>/=> $/.test(v)))process.exit(1);
