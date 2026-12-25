/* わくわくまちあるきマップ — お気に入りスポットの共有（Instagram などへ画像で）
   各地方の散歩アプリと入口ページで共通に使う。
   - お気に入り：localStorage "<地方>-sanpo-fav"（名所IDの配列）。この端末の中だけ。
   - 共有画像：canvas で作る（ストーリーズ用 1080x1920／投稿用 1080x1350）。写真は端末の中で画像にするだけで、外には送らない。
   - 共有：スマホは共有メニュー（navigator.share）で Instagram・LINE などへ。使えない端末は画像を保存。 */
(function(){
  "use strict";
  const SITE="https://tokyowalkingmap.github.io/Walk-map/";
  const NAME="わくわくまちあるきマップ";
  const TAGS="#わくわくまちあるきマップ #土木 #建築 #まちあるき #土木建築散歩";
  const CAT={bridge:"#2F8CFF",rail:"#9A5CF0",water:"#10B3AE",port:"#5DAA2B",tower:"#FF5C7A",modern:"#E89A00",post:"#5B6787",park:"#1F9E5A",xmas:"#D7263D"};
  const ICONS={
    bridge:'<path class="ic" d="M-8,4H8M-7,4Q0,-9 7,4M-3.5,4V-1.2M0,4V-2.5M3.5,4V-1.2"/>',
    rail:'<path class="ic" d="M-5.5,-7h11v11h-11zM-5.5,-1.5h11M-3,7.5l-2,2.5M3,7.5l2,2.5"/>',
    water:'<path class="ic f" d="M0,-8.5C4,-3 6.5,0 6.5,3A6.5,6.5 0 0 1 -6.5,3C-6.5,0 -4,-3 0,-8.5Z"/>',
    port:'<path class="ic" d="M0,-4.5V7.5M-6.5,2Q-6,7.5 0,7.5Q6,7.5 6.5,2M-3.2,-1.5H3.2"/><circle class="ic" cx="0" cy="-6.5" r="2"/>',
    tower:'<path class="ic" d="M0,-9L-5,8.5M0,-9L5,8.5M-2.6,0H2.6M-4,5H4"/>',
    modern:'<path class="ic" d="M-8,-3L0,-9L8,-3ZM-5.5,-0.5V5.5M-1.8,-0.5V5.5M1.8,-0.5V5.5M5.5,-0.5V5.5M-8,8H8"/>',
    post:'<path class="ic" d="M-5,8V-8.5H2V8M2,-3H7V8M-8,8H9M-1.5,-5v.01M-1.5,-1.5v.01M-1.5,2v.01"/>',
    park:'<circle class="ic f" cx="-3" cy="-2" r="4.6"/><circle class="ic f" cx="3.2" cy="-3.2" r="4.2"/><path class="ic" d="M0,1V8.5M-7.5,8.5H7.5"/>',
    xmas:'<path class="ic f" d="M0,-9L-4.5,-2.5H-2.5L-6.5,3H-3.5L-7.5,7.5H7.5L3.5,3H6.5L2.5,-2.5H4.5Z"/><path class="ic" d="M0,7.5V9.5"/>'
  };
  const DISP='"Mochiy Pop One","Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif';
  const BODY='"Zen Maru Gothic","Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic",sans-serif';
  const LAB="わたしのお気に入りスポット";
  const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};

  /* ---------- お気に入り ---------- */
  const favKey=app=>app+"-sanpo-fav";
  function favs(app){try{const v=JSON.parse(ls.get(favKey(app))||"[]");return Array.isArray(v)?v.map(String):[]}catch(e){return []}}
  function isFav(app,id){return favs(app).includes(String(id))}
  function setFav(app,id,on){const l=favs(app).filter(x=>x!==String(id));if(on)l.unshift(String(id));ls.set(favKey(app),JSON.stringify(l));return on}
  function toggleFav(app,id){return setFav(app,id,!isFav(app,id))}

  /* ---------- 描画の道具 ---------- */
  // 共有画像は落ち着いた雑誌風（角ゴシック・細い罫線・写真が主役）。アプリ本体の丸ゴシック・ゲーム調とは分けている
  const KAKU='"Zen Kaku Gothic New","Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
  const P={paper:"#F4F2ED",ink:"#1C2230",sub:"#6A707C",rule:"#1C2230",faint:"#D9D5CC",blue:"#1F3550"};
  let fontCSS=null;
  function fontSheet(){if(fontCSS)return fontCSS;fontCSS=new Promise(res=>{try{const l=document.createElement("link");l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@500;700;900&display=swap";l.onload=()=>res();l.onerror=()=>res();document.head.appendChild(l);setTimeout(res,3000)}catch(e){res()}});return fontCSS}
  fontSheet();
  async function fonts(text){if(!document.fonts||!document.fonts.load)return;await fontSheet();const t="MYFAVORITESPOTS0123456789.・/"+LAB+NAME+"いつか行きたい場所現地で撮影記録発見済みか所"+(text||"");
    try{await Promise.race([Promise.all(["500","700","900"].map(w=>document.fonts.load(w+' 40px "Zen Kaku Gothic New"',t))),new Promise(r=>setTimeout(r,4000))])}catch(e){}}
  function drawIcon(x,svg,cx,cy,scale,color,lw,outline){
    if(!svg)return;x.save();x.translate(cx,cy);x.scale(scale,scale);
    x.strokeStyle=color;x.fillStyle=color;x.lineWidth=lw||2.3;x.lineCap="round";x.lineJoin="round";
    const re=/<(path|circle)\b([^>]*)>/g;let m;
    while((m=re.exec(svg))){const at=m[2],g=k=>{const r=new RegExp("\\b"+k+'="([^"]*)"').exec(at);return r?r[1]:null},fill=/class="[^"]*\bf\b/.test(at);
      let p;if(m[1]==="path"){const d=g("d");if(!d)continue;p=new Path2D(d)}else{p=new Path2D();p.arc(+g("cx")||0,+g("cy")||0,+g("r")||1,0,Math.PI*2)}
      fill&&!outline?x.fill(p):x.stroke(p)}
    x.restore()}
  // 行頭に来ない文字（、。」など）は前の行へ、行末に残らない文字（「（など）は次の行へ
  const NOSTART="、。，．」』）】！？!?ー・…ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ",NOEND="「『（【";
  function lines(x,t,maxW,maxL){t=String(t||"");const out=[];let cur="";
    for(const ch of t){
      if(x.measureText(cur+ch).width>maxW&&cur){
        if(NOSTART.includes(ch)){cur+=ch;continue}
        let carry="";while(cur.length>1&&NOEND.includes(cur[cur.length-1])){carry=cur[cur.length-1]+carry;cur=cur.slice(0,-1)}
        out.push(cur);cur=carry+ch;if(out.length===maxL)break}
      else cur+=ch}
    if(out.length<maxL&&cur)out.push(cur);
    if(out.join("").length<t.length&&out.length){let l=out[out.length-1];while(l&&x.measureText(l+"…").width>maxW)l=l.slice(0,-1);out[out.length-1]=l+"…"}
    return out}
  function fit(x,t,weight,size,min,maxW,maxL){let s=size,l;for(;s>=min;s-=2){x.font=weight+" "+s+"px "+KAKU;l=lines(x,t,maxW,maxL);if(!/…$/.test(l[l.length-1]||""))break}if(s<min)s=min;x.font=weight+" "+s+"px "+KAKU;return {s,l:lines(x,t,maxW,maxL)}}
  function spaced(x,t,X,Y,sp,right){const cs=[...t],w=cs.reduce((a,c)=>a+x.measureText(c).width+sp,0)-sp;let cx=right?X-w:X;x.textAlign="left";for(const c of cs){x.fillText(c,cx,Y);cx+=x.measureText(c).width+sp}return w}
  function loadImg(src){return new Promise(r=>{if(!src)return r(null);const i=new Image();if(/^https?:/.test(src)&&src.indexOf(location.origin)!==0)i.crossOrigin="anonymous";i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src})}
  function cover(x,img,X,Y,W,H){const s=Math.max(W/img.width,H/img.height),iw=img.width*s,ih=img.height*s;x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();x.drawImage(img,X+(W-iw)/2,Y+(H-ih)/2,iw,ih);x.restore()}
  // 写真が無い名所：青焼き（設計図）風の方眼に、分類の絵を細い線で
  function blueprint(x,X,Y,W,H,icon,label){x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();x.fillStyle=P.blue;x.fillRect(X,Y,W,H);
    for(let i=0;i*24<=Math.max(W,H);i++){const a=i%5===0?.16:.07;x.strokeStyle="rgba(255,255,255,"+a+")";x.lineWidth=i%5===0?1.6:1;
      x.beginPath();x.moveTo(X+i*24,Y);x.lineTo(X+i*24,Y+H);x.stroke();x.beginPath();x.moveTo(X,Y+i*24);x.lineTo(X+W,Y+i*24);x.stroke()}
    const s=Math.min(W,H)/40;drawIcon(x,icon,X+W/2,Y+H/2,s,"rgba(255,255,255,.92)",Math.max(.3,3.2/s),true);
    if(label){x.fillStyle="rgba(255,255,255,.75)";x.font="700 "+Math.max(18,Math.round(Math.min(W,H)/36))+"px "+KAKU;x.textBaseline="alphabetic";spaced(x,label,X+Math.min(W,H)/22,Y+H-Math.min(W,H)/22,3)}
    x.restore()}
  function fmtDate(t){if(!t)return "";const d=new Date(t);return isNaN(d)?"":d.getFullYear()+"."+String(d.getMonth()+1).padStart(2,"0")+"."+String(d.getDate()).padStart(2,"0")}
  function hr(x,X,Y,W,w){x.fillStyle=P.rule;x.fillRect(X,Y,W,w||2)}
  function header(x,W,M,y,title,right){x.fillStyle=P.ink;x.textBaseline="alphabetic";x.font="700 30px "+KAKU;spaced(x,title,M,y,7);
    x.font="500 26px "+KAKU;x.fillStyle=P.sub;x.textAlign="left";x.fillText(LAB,M,y+44);
    if(right){x.font="700 26px "+KAKU;x.fillStyle=P.ink;x.textAlign="right";x.fillText(right,W-M,y+44)}
    hr(x,M,y+72,W-M*2,3)}
  function footer(x,W,M,y){hr(x,M,y,W-M*2,2);x.textBaseline="alphabetic";x.fillStyle=P.ink;x.font="900 30px "+KAKU;x.textAlign="left";x.fillText(NAME,M,y+56);
    x.fillStyle=P.sub;x.font="500 24px "+KAKU;x.textAlign="right";x.fillText("tokyowalkingmap.github.io/Walk-map",W-M,y+55)}
  function toBlob(cv){return new Promise((res,rej)=>{try{cv.toBlob(b=>b?res(b):rej(new Error("blob")),"image/jpeg",.92)}catch(e){rej(e)}})}
  const canvas=(W,H)=>{const cv=document.createElement("canvas");cv.width=W;cv.height=H;return cv};

  /* ---------- 1か所のカード ---------- */
  async function spotCard(o,fmt,noPhoto){
    await fonts(o.name+o.catLabel+(o.badge||"")+o.year+o.place+o.region+(o.memo||"")+(o.lede||""));
    const story=fmt!=="post",W=1080,H=story?1920:1350,M=72,cv=canvas(W,H),x=cv.getContext("2d"),col=o.color||CAT[o.cat]||P.ink,icon=o.icon||ICONS[o.cat];
    x.fillStyle=P.paper;x.fillRect(0,0,W,H);
    const hy=story?112:78;header(x,W,M,hy,"MY FAVORITE SPOT",o.region||"");
    // 写真（無ければ青焼き）
    const pY=hy+(story?118:108),pH=story?1020:650,pW=W-M*2;
    const img=noPhoto?null:await loadImg(o.photo);
    if(img)cover(x,img,M,pY,pW,pH);else blueprint(x,M,pY,pW,pH,icon,"");
    // 写真の下の小さな説明
    x.textBaseline="alphabetic";x.font="500 24px "+KAKU;x.fillStyle=P.sub;x.textAlign="left";
    const cap=img?[fmtDate(o.at),o.near?"現地で撮影":"記録"].filter(Boolean).join("　"):(o.found?"発見済み":"いつか行きたい場所");
    x.fillText(cap,M,pY+pH+40);
    if(o.badge){x.font="700 24px "+KAKU;x.textAlign="right";x.fillStyle=P.ink;const bw=x.measureText(o.badge).width;x.fillText(o.badge,W-M-14,pY+pH+40);x.strokeStyle=P.ink;x.lineWidth=2;x.strokeRect(W-M-bw-28,pY+pH+11,bw+28,40)}
    // 分類
    let y=pY+pH+(story?118:100);
    x.fillStyle=col;x.fillRect(M,y-22,22,22);x.font="700 28px "+KAKU;x.fillStyle=P.ink;x.textAlign="left";x.fillText(o.catLabel||"",M+36,y);
    // 名前
    y+=story?26:20;const nm=fit(x,o.name,"900",story?88:72,44,pW,2),lh=Math.round(nm.s*1.22);x.fillStyle=P.ink;x.textBaseline="top";
    nm.l.forEach((t,i)=>x.fillText(t,M-4,y+i*lh));y+=nm.l.length*lh+(story?18:12);
    // 年・場所
    x.font="500 30px "+KAKU;x.fillStyle=P.sub;const meta=[o.year,o.place].filter(Boolean).join("　/　");if(meta){x.fillText(lines(x,meta,pW,1)[0],M,y);y+=story?66:56}
    // メモ（無ければ解説の最初の一文）
    const fy=H-(story?150:118),lh2=story?48:44,room=Math.floor((fy-30-y)/lh2);
    if(room>0){const memo=!!o.memo,t=memo?o.memo:(o.lede||"");if(t){x.font=(memo?"700":"500")+" "+(story?32:29)+"px "+KAKU;x.fillStyle=memo?P.ink:P.sub;const ls=lines(x,t,pW-34,Math.min(room,story?4:3));
      if(memo){x.fillStyle=col;x.fillRect(M,y+2,5,ls.length*lh2-12);x.fillStyle=P.ink}ls.forEach((s,i)=>x.fillText(s,M+(memo?30:0),y+i*lh2))}}
    footer(x,W,M,fy);
    try{return await toBlob(cv)}catch(e){if(!noPhoto&&o.photo)return spotCard(o,fmt,true);throw e}}

  /* ---------- お気に入りのまとめ（入口ページ） ---------- */
  async function listCard(items,fmt,noPhoto){
    if(items.length===1)return spotCard(items[0],fmt,noPhoto);
    const story=fmt!=="post",n=Math.min(items.length,story?6:4),show=items.slice(0,n);
    await fonts(show.map(i=>i.name+i.region).join(""));
    const W=1080,H=story?1920:1350,M=72,cv=canvas(W,H),x=cv.getContext("2d");
    x.fillStyle=P.paper;x.fillRect(0,0,W,H);
    const hy=story?112:78;header(x,W,M,hy,"MY FAVORITE SPOTS",items.length+" か所");
    const rows=Math.ceil(n/2),gap=28,tw=(W-M*2-gap)/2,textH=story?96:84,top=hy+(story?118:108),fy=H-(story?150:118),avail=fy-40-top,
      ih=Math.min(tw*1.25,(avail-gap*(rows-1))/rows-textH),rowH=ih+textH,gY=top+Math.max(0,(avail-(rows*rowH+gap*(rows-1)))/2);
    for(let i=0;i<n;i++){const it=show[i],cx=M+(i%2)*(tw+gap),cy=gY+Math.floor(i/2)*(rowH+gap),img=noPhoto?null:await loadImg(it.photo);
      if(img)cover(x,img,cx,cy,tw,ih);else blueprint(x,cx,cy,tw,ih,it.icon||ICONS[it.cat],"");
      x.textBaseline="alphabetic";x.textAlign="left";
      x.fillStyle=it.color||CAT[it.cat]||P.ink;x.fillRect(cx,cy+ih+22,16,16);
      x.font="700 22px "+KAKU;x.fillStyle=P.sub;x.fillText(String(i+1).padStart(2,"0")+"　"+(it.region||""),cx+28,cy+ih+40);
      const f=fit(x,it.name,"900",story?36:32,24,tw,1);x.fillStyle=P.ink;x.fillText(f.l[0]||"",cx-1,cy+ih+(story?84:76))}
    if(items.length>n){x.font="700 26px "+KAKU;x.fillStyle=P.sub;x.textAlign="right";x.textBaseline="alphabetic";x.fillText("ほか "+(items.length-n)+" か所",W-M,fy-22)}
    footer(x,W,M,fy);
    try{return await toBlob(cv)}catch(e){if(!noPhoto)return listCard(items,fmt,true);throw e}}

  /* ---------- 共有の画面 ---------- */
  let root=null,state=null;
  function addCSS(){const s=document.createElement("style");s.textContent=`
.wks{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;padding:12px;background:rgb(14 21 50 / .6)}
.wks[hidden]{display:none!important}
.wks .wk{position:relative;width:min(440px,100%);max-height:calc(100dvh - 24px);overflow:auto;background:var(--paper,#fff);color:var(--ink,#27335C);border:3px solid var(--line,#27335C);border-radius:26px;box-shadow:0 6px 0 var(--line,#27335C);padding:14px 16px 16px;font:500 14px/1.6 var(--f-body,${BODY})}
.wks h2{margin:2px 44px 10px 2px;font:400 17px/1.35 var(--f-disp,${DISP})}
.wks .wx{position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:50%;border:2.5px solid var(--line,#27335C);background:var(--paper,#fff);color:var(--ink,#27335C);box-shadow:0 2px 0 var(--line,#27335C);font:700 18px/1 sans-serif;cursor:pointer}
.wks .pv{display:grid;place-items:center;background:var(--bg2,#F3FBFF);border:2.5px solid var(--line,#27335C);border-radius:16px;padding:8px;min-height:220px}
.wks .pv img{display:block;max-width:100%;max-height:min(38dvh,420px);border-radius:8px;box-shadow:0 2px 8px rgb(0 0 0 / .18)}
.wks .pv em{font-style:normal;color:var(--ink2,#5A6791);font-weight:700}
.wks .fm{display:flex;gap:8px;margin:10px 0}
.wks .fm button{flex:1;border:2.5px solid var(--line,#27335C);border-radius:999px;background:var(--paper,#fff);color:var(--ink,#27335C);font:700 13px/1.3 var(--f-body,${BODY});padding:7px 8px;cursor:pointer;box-shadow:0 2px 0 var(--line,#27335C)}
.wks .fm button[aria-pressed="true"]{background:var(--gold,#FFC531);color:#27335C}
.wks .go{display:flex;gap:8px}
.wks .go button,.wks .go a{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;min-height:46px;border:3px solid var(--line,#27335C);border-radius:999px;background:var(--paper,#fff);color:var(--ink,#27335C);font:400 14.5px/1.3 var(--f-disp,${DISP});padding:8px 10px;cursor:pointer;box-shadow:0 3px 0 var(--line,#27335C);text-decoration:none}
.wks .go .main{background:var(--accent,#FF7A2F);color:#fff}
.wks .go [aria-disabled="true"],.wks .go :disabled{opacity:.5;pointer-events:none}
.wks .cap{margin-top:12px;background:var(--bg2,#F3FBFF);border:2px dashed var(--rule,#D3E2F3);border-radius:14px;padding:8px 10px;font-size:12.5px;line-height:1.6;white-space:pre-wrap;word-break:break-all}
.wks .cap button{float:right;margin:0 0 4px 8px;border:2px solid var(--line,#27335C);border-radius:999px;background:var(--paper,#fff);color:var(--ink,#27335C);font:700 12px/1.4 var(--f-body,${BODY});padding:2px 10px;cursor:pointer}
.wks .nt{margin:8px 2px 0;font-size:11.5px;color:var(--ink2,#5A6791);line-height:1.6}
.wks button:focus-visible,.wks a:focus-visible{outline:3px solid var(--accent,#FF7A2F);outline-offset:2px}`;document.head.appendChild(s)}
  function ui(){if(root)return root;addCSS();root=document.createElement("div");root.className="wks";root.hidden=true;root.setAttribute("role","dialog");root.setAttribute("aria-modal","true");root.setAttribute("aria-labelledby","wkt");
    root.innerHTML='<div class="wk"><button class="wx" data-w="x" aria-label="閉じる">×</button><h2 id="wkt">お気に入りスポットをシェア</h2><div class="pv" id="wkpv"></div>'+
      '<div class="fm" role="group" aria-label="画像の形"><button data-w="story" aria-pressed="true">ストーリーズ（縦長）</button><button data-w="post" aria-pressed="false">投稿（4:5）</button></div>'+
      '<div class="go"><button class="main" data-w="share" id="wksh">共有する</button><a data-w="save" id="wksv" href="#" download="okiniiri.jpg">画像を保存</a></div>'+
      '<div class="cap"><button data-w="copy">文章をコピー</button><span id="wkcap"></span></div><p class="nt" id="wknt"></p></div>';
    document.body.appendChild(root);
    root.addEventListener("click",e=>{if(e.target===root){close();return}const b=e.target.closest("[data-w]");if(!b||!state)return;const w=b.dataset.w;
      if(w==="x")close();
      else if(w==="story"||w==="post"){if(state.fmt!==w){state.fmt=w;render()}}
      else if(w==="copy"){copy(state.caption);b.textContent="コピーしました"}
      else if(w==="share"){e.preventDefault();doShare()}
      else if(w==="save"){if(!state.blob){e.preventDefault();return}copy(state.caption)}});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!root.hidden){e.stopPropagation();close()}},true);
    return root}
  function copy(t){try{if(navigator.clipboard)navigator.clipboard.writeText(t).catch(()=>{})}catch(e){}}
  function close(){if(!root||root.hidden)return;root.hidden=true;if(state&&state.url)URL.revokeObjectURL(state.url);const f=state&&state.focus;state=null;if(f&&f.focus)try{f.focus({preventScroll:true})}catch(e){}}
  function canFiles(){try{const f=new File([new Blob(["x"],{type:"image/jpeg"})],"a.jpg",{type:"image/jpeg"});return !!(navigator.share&&navigator.canShare&&navigator.canShare({files:[f]}))}catch(e){return false}}
  async function render(){const s=state,my=s.seq=(s.seq||0)+1;
    root.querySelectorAll(".fm button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.w===s.fmt)));
    const pv=root.querySelector("#wkpv"),sh=root.querySelector("#wksh"),sv=root.querySelector("#wksv");
    pv.innerHTML="<em>画像を作っています…</em>";sh.disabled=true;sv.setAttribute("aria-disabled","true");
    let blob=null;try{blob=await s.make(s.fmt)}catch(e){blob=null}
    if(state!==s||s.seq!==my)return;
    if(!blob){pv.innerHTML="<em>画像を作れませんでした</em>";return}
    if(s.url)URL.revokeObjectURL(s.url);s.blob=blob;s.url=URL.createObjectURL(blob);
    pv.innerHTML='<img alt="共有する画像の見本（'+(s.fmt==="post"?"投稿用":"ストーリーズ用")+'）" src="'+s.url+'">';
    sv.href=s.url;sv.download=s.file+"-"+s.fmt+".jpg";sv.removeAttribute("aria-disabled");sh.disabled=false}
  function doShare(){const s=state;if(!s||!s.blob)return;
    const file=new File([s.blob],s.file+"-"+s.fmt+".jpg",{type:"image/jpeg"});
    copy(s.caption);
    // Instagram は文章を受け取らないので画像だけ渡す（文章はコピー済み）
    if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]}))navigator.share({files:[file]}).catch(()=>{});
    else root.querySelector("#wksv").click()}
  function open(opt){ui();if(state&&state.url)URL.revokeObjectURL(state.url);
    state={fmt:"story",make:opt.make,caption:opt.caption,file:opt.file||"okiniiri",focus:document.activeElement};
    root.querySelector("#wkt").textContent=opt.heading;
    root.querySelector("#wkcap").textContent=opt.caption;root.querySelector('[data-w="copy"]').textContent="文章をコピー";
    const cf=canFiles();root.querySelector("#wksh").hidden=!cf;
    root.querySelector("#wknt").textContent=(cf?"「共有する」から Instagram・LINE・X などを選べます。Instagram には文章が付かないので、コピーした文章を貼り付けてください。"
      :"この端末では共有メニューが使えないので、画像を保存してから Instagram などに載せてください。")+"写真はこの端末の中で画像にするだけで、どこにも送りません。";
    root.hidden=false;render();setTimeout(()=>{const b=root.querySelector(cf?"#wksh":".wx");b&&b.focus({preventScroll:true})},60)}

  /* 地方版アプリから：1か所をお気に入りとしてシェア（お気に入りにも入れる） */
  function shareSpot(o){setFav(o.app,o.id,true);
    open({file:"okiniiri-"+o.app+"-"+o.id,heading:"お気に入りスポットをシェア",
      caption:LAB+"：「"+o.name+"」"+(o.place?"（"+o.place+"）":"")+"\n"+TAGS+"\n"+SITE+o.app+"/sanpo/?spot="+encodeURIComponent(o.id),
      make:fmt=>spotCard(o,fmt)})}
  /* 入口ページから：お気に入りをまとめてシェア */
  function shareList(items){if(!items.length)return;
    if(items.length===1){const o=items[0];return open({file:"okiniiri-"+o.app+"-"+o.id,heading:"お気に入りスポットをシェア",caption:LAB+"：「"+o.name+"」"+(o.place?"（"+o.place+"）":"")+"\n"+TAGS+"\n"+SITE+"sanpo/",make:fmt=>spotCard(o,fmt)})}
    open({file:"okiniiri-list",heading:"お気に入りをまとめてシェア",
      caption:LAB+" "+items.length+" か所："+items.slice(0,4).map(i=>"「"+i.name+"」").join("")+(items.length>4?" ほか":"")+"\n"+TAGS+"\n"+SITE+"sanpo/",
      make:fmt=>listCard(items,fmt)})}

  window.WakuShare={favs,isFav,setFav,toggleFav,shareSpot,shareList,spotCard,listCard,ICONS,CAT,SITE,NAME};
})();
