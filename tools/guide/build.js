const a=require('./all.json'), fs=require('fs');
const gulf=s=>typeof s==='string'?s.replace(/[\u064B-\u0652]/g,'').replace(/سواحل البحرين/g,'سواحل الخليج').replace(/في البحرين/g,'في الخليج').replace(/البحرين/g,'الخليج'):s;
const fix=s=>s.replace('نادرة في الخليج لكنها سجلت على سواحل الخليج','نادرة في الخليج لكنها سجلت على بعض سواحله');
const deep=o=>Array.isArray(o)?o.map(deep):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,deep(v)])):(typeof o==='string'?fix(gulf(o)):o);
const svgMap=Object.fromEntries(a.fish.svg);
const fish=a.fish.FISH.map(f=>{const p=a.fish.PHOTOS[f.id]; return deep({id:f.id,ar:f.ar,en:f.en,sci:f.sci,tags:(f.tags||[]).filter(t=>t!=='ban'),
  look:f.id_,where:f.where,lure:f.lure,warn:f.warn.split(/(?<=[.؛])\s*/).filter(x=>!/ممنوع|منع|هذين الشهرين/.test(x)).join(' ').trim(),svg:svgMap[f.id],photo:p&&p.lic?{file:p.file,by:p.by,lic:p.lic,note:p.note}:null});});
const lures=Object.entries(a.lures.LURES).map(([k,v])=>{const p=a.lures.LURE_PHOTOS[k]; return deep({id:k,name:v.name,desc:v.desc,video:v.q,tip:a.tips[k]||null,svg:a.lures.LURE_SVG[k]||null,photo:p&&p.lic?{file:p.file,by:p.by,lic:p.lic}:null});});
const g=a.gear;
const out={fish,lures,gear:deep({basics:g.GEAR_BASICS,setups:g.GEAR_SETUPS,reelSizes:g.REEL_SIZES,accessories:g.ACCESSORIES,checklist:g.CHECKLIST}),terms:deep(a.terms.map(t=>({t:t.t,d:t.d})))};
fs.writeFileSync('/home/claude/sab-repo/mobile/src/data/guide/guide.json',JSON.stringify(out));
console.log(fs.statSync('/home/claude/sab-repo/mobile/src/data/guide/guide.json').size);
console.log(JSON.stringify(out).match(/البحرين/g));
