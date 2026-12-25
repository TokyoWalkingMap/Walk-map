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
// 13:構造物の種類（地図のマークの絵）。名前と諸元から決める。先に当てはまったものを使う
function kindOf(d){const n=d.name.replace(/（.*?）/g,""),full=d.name,t=n+" "+(d.spec||""),c=d.cat;
  if(c==="park")return "park";
  if(/灯台/.test(n))return "light";
  if(/空港/.test(n))return "airport";
  if(/ダム|堰堤|河口堰|洗堰|砂防/.test(n))return "dam";
  if(/水門|閘門|樋門/.test(n))return "gate";
  if(/トンネル|隧道|洞門/.test(n))return "tunnel";
  if(/駅|停車場/.test(n)&&!/駅前/.test(n))return "railway";
  if(/ジャンクション|JCT/.test(n))return "road";
  if(/炭鉱|炭坑|立坑|鉱山|製鉄|製糸|反射炉/.test(n))return "industry";
  if(/タワー|テレビ塔|スカイツリー/.test(n))return "tower";
  if((/橋|ブリッジ/.test(n))&&!/大さん橋|橋本|橋野|跡$|碑$|親柱|石標/.test(n)){
    if(/吊|斜張|かずら/.test(t))return "susp";
    if(/トラス/.test(t))return "truss";
    if(/アーチ|石橋|石造|眼鏡|めがね|太鼓|錦帯/.test(t))return "arch";
    return "bridge"}
  if(/五重塔|三重塔|多宝塔|大塔|塔婆/.test(n))return "pagoda";
  if(/教会|聖堂|天主堂|カテドラル|ハリストス|礼拝堂|チャペル|ニコライ堂/.test(full)&&!/湯島聖堂/.test(full))return "church";
  if(/城|天守|櫓|石垣|五稜郭|砲台|台場/.test(n)&&!/城下町|城跡公園|宮城県|城西|城南|城北/.test(n))return "castle";
  if(c==="port"&&/門$/.test(n))return "castle";
  const NOTREL=/宝物館|博物館|美術館|球場|奏楽堂|徴古館|資料館|記念館|堤$/;
  if(/神社|神宮|大社|東照宮|御嶽|権現|八幡宮|天満宮|稲荷|本殿|拝殿|瑞鳳殿/.test(n)&&!/寺/.test(n)&&!NOTREL.test(n))return "shrine";
  if(/寺|大仏|楼門|山門|三門|仁王門|二王門|鐘楼|伽藍|本堂|堂$/.test(n)&&!/公会堂|議事堂|会堂|食堂|講堂/.test(n)&&!NOTREL.test(n))return "temple";
  if(/駅|鉄道|機関庫|機関区|インクライン|ロープウェイ|ケーブル|地下鉄|電車|線$|車両|鉄橋/.test(n)||(c==="rail"&&/線|鉄/.test(n)))return "railway";
  if(/道路|高速|ループ|石畳|古道|街道|海中道路|アクアライン|道元標|坂$|通$|散策路|遊歩道/.test(n)||(c==="rail"&&/道$/.test(n)))return "road";
  if(/運河|疏水|疎水|用水|水路|通船堀|放水路|分水|堀$|捷水路/.test(n))return "canal";
  if(/港|防波堤|埠頭|桟橋|ドック|船渠|ふ頭|岸壁|波止場/.test(n))return "port";
  if(/製糸|反射炉|鉱山|銀山|銅山|精錬|製錬|発電所|変電所|倉庫|醸造|製鉄|炭鉱|炭坑|工場|紡績|窯|ガスタンク|煙突|集成館|坑/.test(n))return "industry";
  if(/タワー|塔|テレビ塔|時の鐘|通天閣/.test(n)||(c==="tower"&&/山$|60$|ビル/.test(n)))return "tower";
  if(/町並み|集落|宿$|武家屋敷|城下町|伝建|通り$|横丁|茶屋街/.test(n))return "townscape";
  return {bridge:"bridge",rail:"railway",water:"water",port:"port",tower:"temple",modern:"modern",post:"post"}[c]||"modern"}
const out={regions:[],spots:[]};let cats=null;
for(const [key,title,dir,files] of REG){const c={};c.window=c;vm.createContext(c);
  vm.runInContext(files.map(f=>fs.readFileSync(path.join(R,dir,f),"utf8")).join("\n;\n")+";this.D=D;this.CATS=CATS;this.T=TOKYO_MAPS;",c);
  if(!cats)cats={};for(const k in c.CATS)if(!cats[k])cats[k]=c.CATS[k].l;
  const TM=c.window.TokyoMap,ov=c.T.overview;let n=0;
  const areas=TM.AREA_KEYS.map(k=>({key:k,title:c.T[k].title.replace(/（.*）/,""),bbox:c.T[k].bbox}));
  c.D.forEach(d=>{if(!d.ll||d.season)return;const a=TM.areaOf?TM.areaOf(d):null;n++;
    out.spots.push([key,d.id,d.name,d.cat,d.yl,d.area,+d.ll[0].toFixed(5),+d.ll[1].toFixed(5),a?c.T[a].title.replace(/（.*）/,""):"",d.minor?1:0,lede(d.note),cut(d.by,24),d.badge||"",kindOf(d)])});
  out.regions.push({key,title,url:"../"+dir+"/",bbox:ov.bbox,count:n,total:c.D.length,areas});
}
cats.tower="塔・古建築";delete cats.xmas;out.cats=cats;
fs.writeFileSync(path.join(__dirname,"data.js"),"// 自動生成（matome/build.js）\nvar MATOME="+JSON.stringify(out)+";\n");
console.log(out.regions.map(r=>r.title+r.count+"/"+r.total).join(" "),out.spots.length);
