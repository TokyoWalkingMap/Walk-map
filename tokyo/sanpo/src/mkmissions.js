// src/missions.json（構造物ごとの撮影ミッション）から tokyo-missions.js を作る
// 使い方: node src/mkmissions.js  （tokyo/sanpo で実行）
global.window = global;
const fs = require("fs");
for (const f of ["tokyo-data.js", "tokyo-maps.js", "tokyo-maps-gsi.js", "tokyo-mapdraw.js"]) (0, eval)(fs.readFileSync(f, "utf8"));
const M = JSON.parse(fs.readFileSync("src/missions.json", "utf8"));
const TM = window.TokyoMap;
const AN = { marunouchi: "丸の内・日本橋", sumida: "隅田川", ueno: "上野公園", wangan: "湾岸", ochanomizu: "お茶の水・本郷", aoyama: "青山・六本木", shinagawa: "品川・高輪", ikebukuro: "池袋", other: "エリア外" };
let js = "// 東京 土木建築散歩 — 構造物ごとの撮影ミッション（2枚目・3枚目）\n// 元データ src/missions.json から src/mkmissions.js で生成。直接編集しない。\n// XMIS[id] = [{ask:撮ってほしいもの, t:見出し, x:解説}, …]。ここにない構造物は index.html の分類ごとの MIS を使う。\nvar XMIS={};\n";
const groups = {};
D.filter(d => !d.season && M[d.id]).forEach(d => { const a = (d.ll && TM.areaOf(d)) || "other"; (groups[a] = groups[a] || []).push(d) });
for (const a in AN) {
  if (!groups[a]) continue;
  js += "\n/* ---------- " + AN[a] + " ---------- */\n";
  groups[a].forEach(d => { js += "XMIS." + d.id + "=" + JSON.stringify(M[d.id].m.map(m => ({ ask: m[0], t: m[1], x: m[2] }))) + "; // " + d.name + "\n" });
}
fs.writeFileSync("tokyo-missions.js", js);
console.log("tokyo-missions.js:", Object.keys(M).length, "件");
