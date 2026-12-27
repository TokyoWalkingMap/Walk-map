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
  // 共有画像は写真が主役の、癖のない明るいデザイン（角ゴシック・白いカード）。アプリ本体の丸ゴシック・ゲーム調とは分けている
  const KAKU='"Zen Kaku Gothic New","Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
  const P={paper:"#F7F6F2",ink:"#1F2633",sub:"#6B7280",heart:"#F0506E"};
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
  function loadImg(src){return new Promise(r=>{if(!src)return r(null);const i=new Image();if(/^https?:/.test(src)&&src.indexOf(location.origin)!==0)i.crossOrigin="anonymous";i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src})}
  function rr(x,X,Y,W,H,R){x.beginPath();x.moveTo(X+R,Y);x.arcTo(X+W,Y,X+W,Y+H,R);x.arcTo(X+W,Y+H,X,Y+H,R);x.arcTo(X,Y+H,X,Y,R);x.arcTo(X,Y,X+W,Y,R);x.closePath()}
  function cover(x,img,X,Y,W,H,R){const s=Math.max(W/img.width,H/img.height),iw=img.width*s,ih=img.height*s;x.save();R?rr(x,X,Y,W,H,R):(x.beginPath(),x.rect(X,Y,W,H));x.clip();x.drawImage(img,X+(W-iw)/2,Y+(H-ih)/2,iw,ih);x.restore()}
  function mix(hex,t){const n=parseInt(hex.slice(1),16),r=n>>16,g=n>>8&255,b=n&255,f=v=>Math.round(v+(255-v)*t);return "rgb("+f(r)+","+f(g)+","+f(b)+")"}
  // 写真が無い名所：分類の色のやわらかいグラデーションに、分類の絵
  function art(x,X,Y,W,H,R,col,icon,iy){x.save();R?rr(x,X,Y,W,H,R):(x.beginPath(),x.rect(X,Y,W,H));x.clip();
    const g=x.createLinearGradient(X,Y,X+W*.4,Y+H);g.addColorStop(0,mix(col,.62));g.addColorStop(1,mix(col,.08));x.fillStyle=g;x.fillRect(X,Y,W,H);
    x.globalAlpha=.12;x.fillStyle="#fff";x.beginPath();x.arc(X+W*.85,Y+H*.12,Math.min(W,H)*.42,0,Math.PI*2);x.fill();x.beginPath();x.arc(X+W*.1,Y+H*.95,Math.min(W,H)*.32,0,Math.PI*2);x.fill();x.globalAlpha=1;
    drawIcon(x,icon,X+W/2,iy!=null?iy:Y+H/2,Math.min(W,H)/50,"rgba(255,255,255,.95)",1.25);x.restore()}
  function heart(x,cx,cy,s,color){x.save();x.translate(cx,cy);x.scale(s,s);x.fillStyle=color;x.beginPath();x.moveTo(0,8);x.bezierCurveTo(-10,1,-10,-8,-5,-8.5);x.bezierCurveTo(-2.5,-8.8,-.6,-7,0,-5);x.bezierCurveTo(.6,-7,2.5,-8.8,5,-8.5);x.bezierCurveTo(10,-8,10,1,0,8);x.fill();x.restore()}
  function pin(x,cx,cy,s,color){x.save();x.translate(cx,cy);x.scale(s,s);x.fillStyle=color;x.beginPath();x.moveTo(0,10);x.bezierCurveTo(-4,5,-7,1.5,-7,-2.5);x.arc(0,-2.5,7,Math.PI,0);x.bezierCurveTo(7,1.5,4,5,0,10);x.fill();x.fillStyle="#fff";x.beginPath();x.arc(0,-2.6,2.6,0,Math.PI*2);x.fill();x.restore()}
  function fmtDate(t){if(!t)return "";const d=new Date(t);return isNaN(d)?"":d.getFullYear()+"."+String(d.getMonth()+1).padStart(2,"0")+"."+String(d.getDate()).padStart(2,"0")}
  function shade(x,Y0,Y1,a0,a1){const g=x.createLinearGradient(0,Y0,0,Y1);g.addColorStop(0,"rgba(0,0,0,"+a0+")");g.addColorStop(1,"rgba(0,0,0,"+a1+")");x.fillStyle=g;x.fillRect(0,Y0,1080,Y1-Y0)}
  function label(x,M,y,h,fs){x.font="700 "+fs+"px "+KAKU;const t=LAB,w=x.measureText(t).width+h*1.55;x.save();x.shadowColor="rgba(0,0,0,.18)";x.shadowBlur=18;x.shadowOffsetY=4;x.fillStyle="rgba(255,255,255,.94)";rr(x,M,y,w,h,h/2);x.fill();x.restore();
    heart(x,M+h*.52,y+h/2+1,h/36,P.heart);x.fillStyle=P.ink;x.textAlign="left";x.textBaseline="middle";x.fillText(t,M+h*.95,y+h/2+2)}
  function brand(x,W,y,light,small){x.textAlign="center";x.textBaseline="alphabetic";x.save();if(light){x.shadowColor="rgba(0,0,0,.35)";x.shadowBlur=12}
    x.fillStyle=light?"#fff":P.ink;x.font="700 "+(small?30:34)+"px "+KAKU;x.fillText(NAME,W/2,y);x.fillStyle=light?"rgba(255,255,255,.88)":P.sub;x.font="500 "+(small?22:24)+"px "+KAKU;x.fillText("tokyowalkingmap.github.io/Walk-map",W/2,y+(small?36:42));x.restore()}
  function toBlob(cv){return new Promise((res,rej)=>{try{cv.toBlob(b=>b?res(b):rej(new Error("blob")),"image/jpeg",.92)}catch(e){rej(e)}})}
  const canvas=(W,H)=>{const cv=document.createElement("canvas");cv.width=W;cv.height=H;return cv};

  /* ---------- 1か所のカード（写真を画面いっぱいに、白いカードに名前と場所） ---------- */
  async function spotCard(o,fmt,noPhoto){
    await fonts(o.name+o.catLabel+(o.badge||"")+o.year+o.place+o.region+(o.memo||"")+(o.lede||""));
    const story=fmt!=="post",W=1080,H=story?1920:1350,M=story?60:52,cv=canvas(W,H),x=cv.getContext("2d"),col=o.color||CAT[o.cat]||P.ink,icon=o.icon||ICONS[o.cat];
    const img=noPhoto?null:await loadImg(o.photo);
    // 説明のカードの中身を先に測る
    const CW=W-M*2,pad=story?50:42,TW=CW-pad*2,nameS=story?74:62;
    const nm=fit(x,o.name,"700",nameS,40,TW,2),nlh=Math.round(nm.s*1.25);
    x.font="500 "+(story?30:27)+"px "+KAKU;const meta=[o.place,o.year].filter(Boolean).join("・"),metaL=lines(x,meta,TW-40,1);
    const memo=!!o.memo,txt=memo?o.memo:(o.lede||""),tfs=story?30:27,tlh=Math.round(tfs*1.6);x.font=(memo?"700 ":"500 ")+tfs+"px "+KAKU;const tl=txt?lines(x,txt,TW-(memo?48:0),story?3:2):[];
    const rowH=story?44:40,cardH=pad+rowH+16+nm.l.length*nlh+(metaL[0]?(story?52:46):0)+(tl.length?16+tl.length*tlh+(memo?32:0):0)+pad-6;
    const brandH=story?220:150,cardY=H-brandH-cardH;
    // 背景：写真（無ければ分類の色）
    if(img)cover(x,img,0,0,W,H);else art(x,0,0,W,H,0,col,icon,cardY*.48+40);
    if(img){shade(x,0,story?380:300,.32,0)}shade(x,H-(story?560:420),H,0,img?.5:.28);
    label(x,M,story?96:56,story?76:66,story?31:28);
    if(o.region){const ly=story?96:56,lh=story?76:66;x.font="700 "+(story?27:24)+"px "+KAKU;const rw=x.measureText(o.region).width+lh*.7;x.save();x.shadowColor="rgba(0,0,0,.18)";x.shadowBlur=18;x.shadowOffsetY=4;x.fillStyle="rgba(255,255,255,.94)";rr(x,W-M-rw,ly,rw,lh,lh/2);x.fill();x.restore();
      x.fillStyle=P.sub;x.textAlign="center";x.textBaseline="middle";x.fillText(o.region,W-M-rw/2,ly+lh/2+2)}
    // 白いカード
    x.save();x.shadowColor="rgba(0,0,0,.22)";x.shadowBlur=40;x.shadowOffsetY=10;x.fillStyle="rgba(255,255,255,.97)";rr(x,M,cardY,CW,cardH,story?40:34);x.fill();x.restore();
    let y=cardY+pad,L=M+pad;
    x.textBaseline="middle";x.textAlign="left";x.fillStyle=col;x.beginPath();x.arc(L+10,y+rowH/2,10,0,Math.PI*2);x.fill();
    x.font="700 "+(story?28:25)+"px "+KAKU;x.fillStyle=P.sub;x.fillText(o.catLabel||"",L+30,y+rowH/2+1);
    let bx=L+30+x.measureText(o.catLabel||"").width+16;
    if(o.badge){x.font="700 "+(story?24:22)+"px "+KAKU;const bw=x.measureText(o.badge).width+28;x.fillStyle=mix(col,.85);rr(x,bx,y+rowH/2-19,bw,38,19);x.fill();x.fillStyle=P.ink;x.textAlign="center";x.fillText(o.badge,bx+bw/2,y+rowH/2+1);x.textAlign="left"}
    const cap=img?[fmtDate(o.at),o.near?"現地で撮影":""].filter(Boolean).join(" "):(o.found?"発見済み":"いつか行きたい");
    if(cap){x.font="500 "+(story?24:22)+"px "+KAKU;x.fillStyle=P.sub;x.textAlign="right";x.fillText(cap,M+CW-pad,y+rowH/2+1);x.textAlign="left"}
    y+=rowH+16;x.textBaseline="top";x.font="700 "+nm.s+"px "+KAKU;x.fillStyle=P.ink;nm.l.forEach((t,i)=>x.fillText(t,L-2,y+i*nlh));y+=nm.l.length*nlh;
    if(metaL[0]){pin(x,L+12,y+(story?26:23),story?1.6:1.45,col);x.font="500 "+(story?30:27)+"px "+KAKU;x.fillStyle=P.sub;x.textBaseline="middle";x.fillText(metaL[0],L+38,y+(story?26:23)+1);y+=story?52:46}
    if(tl.length){y+=16;x.textBaseline="top";
      if(memo){x.fillStyle="#F3F4F7";rr(x,L,y,TW,tl.length*tlh+32,22);x.fill();x.fillStyle=P.ink;x.font="700 "+tfs+"px "+KAKU;tl.forEach((t,i)=>x.fillText(t,L+24,y+16+i*tlh+4))}
      else{x.fillStyle=P.sub;x.font="500 "+tfs+"px "+KAKU;tl.forEach((t,i)=>x.fillText(t,L,y+i*tlh))}}
    brand(x,W,H-(story?130:86),true,!story);
    try{return await toBlob(cv)}catch(e){if(!noPhoto&&o.photo)return spotCard(o,fmt,true);throw e}}

  /* ---------- お気に入りのまとめ（入口ページ） ---------- */
  async function listCard(items,fmt,noPhoto){
    if(items.length===1)return spotCard(items[0],fmt,noPhoto);
    const story=fmt!=="post",n=Math.min(items.length,story?6:4),show=items.slice(0,n);
    await fonts(show.map(i=>i.name+i.region).join(""));
    const W=1080,H=story?1920:1350,M=story?64:56,cv=canvas(W,H),x=cv.getContext("2d");
    x.fillStyle=P.paper;x.fillRect(0,0,W,H);
    // 見出し
    const ty=story?150:92;heart(x,W/2,ty-(story?62:50),story?3.2:2.7,P.heart);
    x.textAlign="center";x.textBaseline="alphabetic";x.fillStyle=P.ink;x.font="700 "+(story?56:48)+"px "+KAKU;x.fillText(LAB,W/2,ty+(story?24:18));
    x.font="500 "+(story?28:25)+"px "+KAKU;x.fillStyle=P.sub;x.fillText(items.length+" か所",W/2,ty+(story?74:62));
    const rows=Math.ceil(n/2),gap=story?32:28,tw=(W-M*2-gap)/2,textH=story?92:82,top=ty+(story?126:104),bottom=H-(story?190:130),avail=bottom-top,
      ih=Math.min(tw*1.2,(avail-gap*(rows-1))/rows-textH),rowH=ih+textH,gY=top+Math.max(0,(avail-(rows*rowH+gap*(rows-1)))/2);
    for(let i=0;i<n;i++){const it=show[i],cx=M+(i%2)*(tw+gap),cy=gY+Math.floor(i/2)*(rowH+gap),col=it.color||CAT[it.cat]||P.ink,img=noPhoto?null:await loadImg(it.photo);
      x.save();x.shadowColor="rgba(0,0,0,.14)";x.shadowBlur=24;x.shadowOffsetY=6;x.fillStyle="#fff";rr(x,cx,cy,tw,ih,28);x.fill();x.restore();
      if(img)cover(x,img,cx,cy,tw,ih,28);else art(x,cx,cy,tw,ih,28,col,it.icon||ICONS[it.cat]);
      x.textAlign="left";x.textBaseline="alphabetic";const f=fit(x,it.name,"700",story?34:30,22,tw-8,1);x.fillStyle=P.ink;x.fillText(f.l[0]||"",cx+4,cy+ih+(story?50:44));
      x.fillStyle=col;x.beginPath();x.arc(cx+12,cy+ih+(story?78:70),7,0,Math.PI*2);x.fill();x.font="500 "+(story?24:22)+"px "+KAKU;x.fillStyle=P.sub;x.fillText((it.region||"")+(it.catLabel?"・"+it.catLabel.replace(/（.*）/,""):""),cx+28,cy+ih+(story?86:78))}
    if(items.length>n){x.font="700 26px "+KAKU;x.fillStyle=P.sub;x.textAlign="center";x.textBaseline="alphabetic";x.fillText("ほか "+(items.length-n)+" か所",W/2,bottom+10)}
    brand(x,W,H-(story?110:66),false,!story);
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
.wks .pk{display:flex;align-items:center;gap:8px;margin:0 0 10px;flex-wrap:wrap}
.wks .pk>b{font:700 12.5px/1 var(--f-body,${BODY});color:var(--ink2,#5A6791);margin-right:2px}
.wks .pks{display:flex;gap:7px;flex-wrap:wrap;flex:1}
.wks .pks button{width:52px;height:52px;padding:0;border:2.5px solid var(--line,#27335C);border-radius:12px;background:var(--bg2,#F3FBFF);color:var(--ink,#27335C);overflow:hidden;cursor:pointer;font:700 11px/1.25 var(--f-body,${BODY})}
.wks .pks button img{width:100%;height:100%;object-fit:cover;display:block}
.wks .pks button[aria-pressed="true"]{outline:3px solid var(--accent,#FF7A2F);outline-offset:2px}
.wks .pks .own{width:auto;padding:0 12px;border-style:dashed;background:var(--paper,#fff)}
.wks .nt{margin:8px 2px 0;font-size:11.5px;color:var(--ink2,#5A6791);line-height:1.6}
.wks button:focus-visible,.wks a:focus-visible{outline:3px solid var(--accent,#FF7A2F);outline-offset:2px}`;document.head.appendChild(s)}
  function ui(){if(root)return root;addCSS();root=document.createElement("div");root.className="wks";root.hidden=true;root.setAttribute("role","dialog");root.setAttribute("aria-modal","true");root.setAttribute("aria-labelledby","wkt");
    root.innerHTML='<div class="wk"><button class="wx" data-w="x" aria-label="閉じる">×</button><h2 id="wkt">お気に入りスポットをシェア</h2><div class="pv" id="wkpv"></div>'+
      '<div class="fm" role="group" aria-label="画像の形"><button data-w="story" aria-pressed="true">ストーリーズ（縦長）</button><button data-w="post" aria-pressed="false">投稿（4:5）</button></div>'+
      '<div class="pk" id="wkpk" hidden><b>写真</b><div class="pks" id="wkpks" role="group" aria-label="使う写真"></div><input type="file" accept="image/*" id="wkfile" hidden></div>'+
      '<div class="go"><button class="main" data-w="share" id="wksh">共有する</button><a data-w="save" id="wksv" href="#" download="okiniiri.jpg">画像を保存</a></div>'+
      '<div class="cap"><button data-w="copy">文章をコピー</button><span id="wkcap"></span></div><p class="nt" id="wknt"></p></div>';
    document.body.appendChild(root);
    root.addEventListener("click",e=>{if(e.target===root){close();return}const b=e.target.closest("[data-w]");if(!b||!state)return;const w=b.dataset.w;
      if(w==="x")close();
      else if(w==="story"||w==="post"){if(state.fmt!==w){state.fmt=w;render()}}
      else if(w==="pk"){const i=b.dataset.i;state.pick=i==="own"?"own":+i;picker();render()}
      else if(w==="own"){const fi=root.querySelector("#wkfile");fi.value="";fi.click()}
      else if(w==="copy"){copy(state.caption);b.textContent="コピーしました"}
      else if(w==="share"){e.preventDefault();doShare()}
      else if(w==="save"){if(!state.blob){e.preventDefault();return}copy(state.caption)}});
    root.querySelector("#wkfile").addEventListener("change",e=>{const f=e.target.files&&e.target.files[0];if(!f||!state)return;
      if(state.own)URL.revokeObjectURL(state.own.url);state.own={url:URL.createObjectURL(f),at:f.lastModified||0,near:false};state.pick="own";picker();render()});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!root.hidden){e.stopPropagation();close()}},true);
    return root}
  function copy(t){try{if(navigator.clipboard)navigator.clipboard.writeText(t).catch(()=>{})}catch(e){}}
  function close(){if(!root||root.hidden)return;root.hidden=true;if(state&&state.url)URL.revokeObjectURL(state.url);if(state&&state.own)URL.revokeObjectURL(state.own.url);const f=state&&state.focus;state=null;if(f&&f.focus)try{f.focus({preventScroll:true})}catch(e){}}
  function canFiles(){try{const f=new File([new Blob(["x"],{type:"image/jpeg"})],"a.jpg",{type:"image/jpeg"});return !!(navigator.share&&navigator.canShare&&navigator.canShare({files:[f]}))}catch(e){return false}}
  // 使う写真：記録した写真（最大3枚）・絵・端末の写真（その場で選ぶだけで、アプリには保存しない）
  function picker(){const s=state,box=root.querySelector("#wkpk");box.hidden=!s.photos;if(!s.photos)return;
    const btn=(i,inner,lab)=>'<button data-w="pk" data-i="'+i+'" aria-pressed="'+(s.pick===i)+'" aria-label="'+lab+'">'+inner+'</button>';
    root.querySelector("#wkpks").innerHTML=s.photos.map((p,i)=>btn(i,'<img alt="" src="'+p.url+'">',"記録した写真 "+(i+1))).join("")+
      (s.own?btn("own",'<img alt="" src="'+s.own.url+'">',"端末から選んだ写真"):"")+btn(-1,"写真<br>なし","写真なし（分類の絵）")+
      '<button class="own" data-w="own">＋ 端末の写真</button>'}
  function chosen(){const s=state,p=s.pick==="own"?s.own:s.pick>=0?s.photos[s.pick]:null;return Object.assign({},s.base,{photo:p?p.url:null,at:p?p.at:0,near:!!(p&&p.near)})}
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
    if(state&&state.own)URL.revokeObjectURL(state.own.url);
    state={fmt:"story",make:opt.make,caption:opt.caption,file:opt.file||"okiniiri",focus:document.activeElement,base:opt.base,photos:opt.photos,pick:opt.photos&&opt.photos.length?0:-1,own:null};picker();
    root.querySelector("#wkt").textContent=opt.heading;
    root.querySelector("#wkcap").textContent=opt.caption;root.querySelector('[data-w="copy"]').textContent="文章をコピー";
    const cf=canFiles();root.querySelector("#wksh").hidden=!cf;
    root.querySelector("#wknt").textContent=(cf?"「共有する」から Instagram・LINE・X などを選べます。Instagram には文章が付かないので、コピーした文章を貼り付けてください。"
      :"この端末では共有メニューが使えないので、画像を保存してから Instagram などに載せてください。")+"写真はこの端末の中で画像にするだけで、どこにも送りません。"+(opt.photos?"「＋ 端末の写真」で選んだ写真は、この画像に使うだけで記録には入りません。":"");
    root.hidden=false;render();setTimeout(()=>{const b=root.querySelector(cf?"#wksh":".wx");b&&b.focus({preventScroll:true})},60)}

  function spotPhotos(o){const l=(o.photos||[]).filter(p=>p&&p.url);if(!l.length&&o.photo)l.push({url:o.photo,at:o.at,near:o.near});return l}
  /* 地方版アプリから：1か所をお気に入りとしてシェア（お気に入りにも入れる） */
  function shareSpot(o){setFav(o.app,o.id,true);
    open({file:"okiniiri-"+o.app+"-"+o.id,heading:"お気に入りスポットをシェア",
      caption:LAB+"：「"+o.name+"」"+(o.place?"（"+o.place+"）":"")+"\n"+TAGS+"\n"+SITE+o.app+"/sanpo/?spot="+encodeURIComponent(o.id),
      base:o,photos:spotPhotos(o),make:fmt=>spotCard(chosen(),fmt)})}
  /* 入口ページから：お気に入りをまとめてシェア */
  function shareList(items){if(!items.length)return;
    if(items.length===1){const o=items[0];return open({file:"okiniiri-"+o.app+"-"+o.id,heading:"お気に入りスポットをシェア",caption:LAB+"：「"+o.name+"」"+(o.place?"（"+o.place+"）":"")+"\n"+TAGS+"\n"+SITE+"sanpo/",base:o,photos:spotPhotos(o),make:fmt=>spotCard(chosen(),fmt)})}
    open({file:"okiniiri-list",heading:"お気に入りをまとめてシェア",
      caption:LAB+" "+items.length+" か所："+items.slice(0,4).map(i=>"「"+i.name+"」").join("")+(items.length>4?" ほか":"")+"\n"+TAGS+"\n"+SITE+"sanpo/",
      make:fmt=>listCard(items,fmt)})}

  window.WakuShare={favs,isFav,setFav,toggleFav,shareSpot,shareList,spotCard,listCard,ICONS,CAT,SITE,NAME};
})();
