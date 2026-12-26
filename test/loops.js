const D=require('../day.js');let n=0,stuck={};for(let s=1;s<400;s++){const c=D.deal(s);c.lyrics=[['甲','乙','丙','丁','戊'],['子','丑','寅','卯']];const w=new D.World(c),g=D.day(c,w);let x=g.next(),k=0;while(!x.done){const q=x.value;if(++k>450){stuck[q.title]=(stuck[q.title]||0)+1;break}if(q.k=='run'){let z=0;while(w.t<q.to&&!(q.until&&q.until())){w.step();if(++z>9000){stuck['RUN '+q.title]=1;k=999;break}}x=g.next()}else{if(/——」/.test(q.title))n++;x=g.next(0)}}}console.log(n,stuck)
if(Object.keys(stuck).length)process.exit(1);
// 引擎要在每個瀏覽器都算出同一天：不能用亂數當排序條件，也不能用 Math.random
{const s=require('fs').readFileSync(__dirname+'/../day.js','utf8').replace(/\/\/.*/g,''),n=(s.match(/sort\(\(\) =>|Math\.random/g)||[]).length;console.log('engine-dependent random',n);if(n)process.exit(1)}
