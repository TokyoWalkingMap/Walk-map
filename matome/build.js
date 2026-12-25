// 地方版（全11地方）の名所をまとめて matome/data.js を作る： node matome/build.js
const fs=require("fs"),vm=require("vm"),path=require("path");const R=path.join(__dirname,"..");
const REG=[["tokyo","東京","tokyo/sanpo",["tokyo-data.js","tokyo-maps.js","tokyo-maps-gsi.js","tokyo-mapdraw.js"]],
 ["kansai","関西","kansai/sanpo",["data.js","maps.js","mapdraw.js"]],["hokuriku","北陸","hokuriku/sanpo",["data.js","maps.js","mapdraw.js"]],["kyushu","九州","kyushu/sanpo",["data.js","maps.js","mapdraw.js"]]];
// 2026-12-25 追加の地方（北から順に並べ直す）
for(const [k,t] of [["hokkaido","北海道"],["tohoku","東北"],["kanto","関東"],["tokai","東海・甲信"],["chugoku","中国"],["shikoku","四国"],["okinawa","沖縄"]])REG.push([k,t,k+"/sanpo",["data.js","maps.js","mapdraw.js"]]);
const ORD=["hokkaido","tohoku","tokyo","kanto","hokuriku","tokai","kansai","chugoku","shikoku","kyushu","okinawa"];REG.sort((a,b)=>ORD.indexOf(a[0])-ORD.indexOf(b[0]));
// 10:解説の最初の一文（地方版で写真を撮る前に読める範囲）、11:設計・施工、12:文化財などの印
const cut=(t,n)=>{t=String(t||"").trim();return t.length>n?t.slice(0,n-1)+"…":t};
const lede=t=>{t=String(t||"").trim();const i=t.indexOf("。");return cut(i>=0?t.slice(0,i+1):t,56)};
const out={regions:[],spots:[]};let cats=null;
for(const [key,title,dir,files] of REG){const c={};c.window=c;vm.createContext(c);
  vm.runInContext(files.map(f=>fs.readFileSync(path.join(R,dir,f),"utf8")).join("\n;\n")+";this.D=D;this.CATS=CATS;this.T=TOKYO_MAPS;",c);
  if(!cats)cats={};for(const k in c.CATS)if(!cats[k])cats[k]=c.CATS[k].l;
  const TM=c.window.TokyoMap,ov=c.T.overview;let n=0;
  const areas=TM.AREA_KEYS.map(k=>({key:k,title:c.T[k].title.replace(/（.*）/,""),bbox:c.T[k].bbox}));
  c.D.forEach(d=>{if(!d.ll||d.season)return;const a=TM.areaOf?TM.areaOf(d):null;n++;
    out.spots.push([key,d.id,d.name,d.cat,d.yl,d.area,+d.ll[0].toFixed(5),+d.ll[1].toFixed(5),a?c.T[a].title.replace(/（.*）/,""):"",d.minor?1:0,lede(d.note),cut(d.by,24),d.badge||""])});
  out.regions.push({key,title,url:"../"+dir+"/",bbox:ov.bbox,count:n,total:c.D.length,areas});
}
cats.tower="塔・古建築";delete cats.xmas;out.cats=cats;
fs.writeFileSync(path.join(__dirname,"data.js"),"// 自動生成（matome/build.js）\nvar MATOME="+JSON.stringify(out)+";\n");
console.log(out.regions.map(r=>r.title+r.count+"/"+r.total).join(" "),out.spots.length);
