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
  const C={bg:"#DDF2FF",bg2:"#F3FBFF",paper:"#FFFFFF",ink:"#27335C",ink2:"#5A6791",gold:"#FFC531",heart:"#F23D6D",stripe:"#CDE9FA"};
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
  function drawIcon(x,svg,cx,cy,scale,color){
    if(!svg)return;x.save();x.translate(cx,cy);x.scale(scale,scale);
    x.strokeStyle=color;x.fillStyle=color;x.lineWidth=2.3;x.lineCap="round";x.lineJoin="round";
    const re=/<(path|circle)\b([^>]*)>/g;let m;
    while((m=re.exec(svg))){const at=m[2],g=k=>{const r=new RegExp("\\b"+k+'="([^"]*)"').exec(at);return r?r[1]:null},fill=/class="[^"]*\bf\b/.test(at);
      let p;if(m[1]==="path"){const d=g("d");if(!d)continue;p=new Path2D(d)}else{p=new Path2D();p.arc(+g("cx")||0,+g("cy")||0,+g("r")||1,0,Math.PI*2)}
      fill?x.fill(p):x.stroke(p)}
    x.restore()}
  function rr(x,X,Y,W,H,R){x.beginPath();x.moveTo(X+R,Y);x.arcTo(X+W,Y,X+W,Y+H,R);x.arcTo(X+W,Y+H,X,Y+H,R);x.arcTo(X,Y+H,X,Y,R);x.arcTo(X,Y,X+W,Y,R);x.closePath()}
  function box(x,X,Y,W,H,R,fill,bw,sh){if(sh){x.fillStyle=C.ink;rr(x,X,Y+sh,W,H,R);x.fill()}x.fillStyle=fill;rr(x,X,Y,W,H,R);x.fill();if(bw){x.lineWidth=bw;x.strokeStyle=C.ink;rr(x,X,Y,W,H,R);x.stroke()}}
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
  function fit(x,t,weight,font,size,min,maxW,maxL){let s=size,l;for(;s>=min;s-=2){x.font=weight+" "+s+"px "+font;l=lines(x,t,maxW,maxL);if(!/…$/.test(l[l.length-1]||""))break}if(s<min)s=min;x.font=weight+" "+s+"px "+font;return {s,l:lines(x,t,maxW,maxL)}}
  function loadImg(src){return new Promise(r=>{if(!src)return r(null);const i=new Image();if(/^https?:/.test(src)&&src.indexOf(location.origin)!==0)i.crossOrigin="anonymous";i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src})}
  async function fonts(text){if(!document.fonts||!document.fonts.load)return;const t=LAB+NAME+"ほか所"+(text||"");
    try{await Promise.race([Promise.all([document.fonts.load('400 60px "Mochiy Pop One"',t),document.fonts.load('900 40px "Zen Maru Gothic"',t),document.fonts.load('700 30px "Zen Maru Gothic"',t),document.fonts.load('500 30px "Zen Maru Gothic"',t)]),new Promise(r=>setTimeout(r,4000))])}catch(e){}}
  function bg(x,W,H){x.fillStyle=C.bg;x.fillRect(0,0,W,H);x.save();x.strokeStyle=C.stripe;x.lineWidth=26;for(let i=-H;i<W;i+=90){x.beginPath();x.moveTo(i,0);x.lineTo(i+H,H);x.stroke()}x.restore()}
  function heart(x,cx,cy,s,color){x.save();x.translate(cx,cy);x.scale(s,s);x.fillStyle=color;x.beginPath();x.moveTo(0,8);x.bezierCurveTo(-10,1,-10,-8,-5,-8.5);x.bezierCurveTo(-2.5,-8.8,-.6,-7,0,-5);x.bezierCurveTo(.6,-7,2.5,-8.8,5,-8.5);x.bezierCurveTo(10,-8,10,1,0,8);x.fill();x.restore()}
  function head(x,W,y){x.font="400 46px "+DISP;const lw=x.measureText(LAB).width+150,L=W/2-lw/2;
    box(x,L,y,lw,96,48,C.gold,7,7);heart(x,L+62,y+49,2.6,C.heart);x.fillStyle=C.ink;x.textAlign="left";x.textBaseline="middle";x.fillText(LAB,L+104,y+52)}
  function foot(x,W,y){x.textAlign="center";x.textBaseline="alphabetic";x.fillStyle=C.ink;x.font="400 46px "+DISP;x.fillText(NAME,W/2,y);x.fillStyle=C.ink2;x.font="700 27px "+BODY;x.fillText("tokyowalkingmap.github.io/Walk-map",W/2,y+46)}
  function cover(x,img,X,Y,W,H){const s=Math.max(W/img.width,H/img.height),iw=img.width*s,ih=img.height*s;x.drawImage(img,X+(W-iw)/2,Y+(H-ih)/2,iw,ih)}
  function stripes(x,X,Y,W,H){x.save();x.globalAlpha=.16;x.strokeStyle="#fff";x.lineWidth=30;for(let i=-H;i<W;i+=110){x.beginPath();x.moveTo(X+i,Y);x.lineTo(X+i+H,Y+H);x.stroke()}x.restore()}
  function toBlob(cv){return new Promise((res,rej)=>{try{cv.toBlob(b=>b?res(b):rej(new Error("blob")),"image/jpeg",.92)}catch(e){rej(e)}})}
  const canvas=(W,H)=>{const cv=document.createElement("canvas");cv.width=W;cv.height=H;return cv};

  /* ---------- 1か所のカード ---------- */
  async function spotCard(o,fmt,noPhoto){
    await fonts(o.name+o.catLabel+(o.badge||"")+o.year+o.place+o.region+(o.memo||"")+(o.lede||""));
    const story=fmt!=="post",W=1080,H=story?1920:1350,cv=canvas(W,H),x=cv.getContext("2d"),col=o.color||CAT[o.cat]||C.ink,icon=o.icon||ICONS[o.cat];
    bg(x,W,H);
    const topY=story?110:52;head(x,W,topY);
    // 写真（無ければ分類の色と絵）
    const pX=80,pY=topY+(story?150:128),pW=W-160,pH=story?960:560,R=44;
    box(x,pX,pY,pW,pH,R,col,0,14);
    const img=noPhoto?null:await loadImg(o.photo);
    x.save();rr(x,pX,pY,pW,pH,R);x.clip();
    if(img)cover(x,img,pX,pY,pW,pH);else{x.fillStyle=col;x.fillRect(pX,pY,pW,pH);stripes(x,pX,pY,pW,pH);drawIcon(x,icon,W/2,pY+pH/2,story?17:11,"#fff")}
    x.restore();x.lineWidth=9;x.strokeStyle=C.ink;rr(x,pX,pY,pW,pH,R);x.stroke();
    // 写真の上：地方のアプリ名・発見のスタンプ
    if(o.region){x.font="900 30px "+BODY;const rw=x.measureText(o.region).width+48;box(x,pX+28,pY+28,rw,58,29,C.paper,5,4);x.fillStyle=C.ink;x.textAlign="center";x.textBaseline="middle";x.fillText(o.region,pX+28+rw/2,pY+59)}
    if(o.found){x.font="400 34px "+DISP;const st=o.near?"現地で発見":"記録",sw=x.measureText(st).width+60;x.save();x.translate(pX+pW-sw/2-30,pY+pH-60);x.rotate(-.06);box(x,-sw/2,-34,sw,68,34,o.near?C.gold:C.paper,6,5);x.fillStyle=C.ink;x.textAlign="center";x.textBaseline="middle";x.fillText(st,0,2);x.restore()}
    // 説明のカード
    const iY=pY+pH+(story?60:44),iH=story?H-iY-210:H-iY-140,L=pX+50,CW=pW-100;
    box(x,pX,iY,pW,iH,40,C.paper,8,12);
    let y=iY+52;
    x.fillStyle=col;x.beginPath();x.arc(L+34,y+12,36,0,Math.PI*2);x.fill();x.lineWidth=5;x.strokeStyle=C.ink;x.stroke();drawIcon(x,icon,L+34,y+12,2.3,"#fff");
    x.font="900 32px "+BODY;x.fillStyle=C.ink2;x.textAlign="left";x.textBaseline="middle";x.fillText(o.catLabel||"",L+90,y+14);
    if(o.badge){const cl=x.measureText(o.catLabel||"").width;x.font="400 26px "+DISP;const bw=x.measureText(o.badge).width+36,bx=L+90+cl+18;if(bx+bw<=L+CW){box(x,bx,y-11,bw,48,24,C.gold,4,3);x.fillStyle=C.ink;x.textAlign="center";x.fillText(o.badge,bx+bw/2,y+14)}}
    y+=story?70:62;
    const nm=fit(x,o.name,"400",DISP,story?76:64,40,CW,2),lh=Math.round(nm.s*1.28);x.fillStyle=C.ink;x.textAlign="left";x.textBaseline="top";
    nm.l.forEach((t,i)=>x.fillText(t,L,y+i*lh));y+=nm.l.length*lh+10;
    x.font="700 32px "+BODY;x.fillStyle=C.ink2;const meta=[o.year,o.place].filter(Boolean).join("・");if(meta){x.fillText(lines(x,meta,CW,1)[0],L,y);y+=54}
    const room=Math.floor((iY+iH-44-y)/46);
    if(room>0){const t=o.memo?"「"+o.memo+"」":(o.lede||"");if(t){x.font=(o.memo?"700":"500")+" 31px "+BODY;x.fillStyle=C.ink;lines(x,t,CW,room).forEach((s,i)=>x.fillText(s,L,y+i*46))}}
    foot(x,W,H-(story?100:58));
    try{return await toBlob(cv)}catch(e){if(!noPhoto&&o.photo)return spotCard(o,fmt,true);throw e}}

  /* ---------- お気に入りのまとめ（入口ページ） ---------- */
  async function listCard(items,fmt,noPhoto){
    if(items.length===1)return spotCard(items[0],fmt,noPhoto);
    const story=fmt!=="post",n=Math.min(items.length,story?6:4),show=items.slice(0,n);
    await fonts(show.map(i=>i.name+i.region).join(""));
    const W=1080,H=story?1920:1350,cv=canvas(W,H),x=cv.getContext("2d");
    bg(x,W,H);const topY=story?110:52;head(x,W,topY);
    const rows=Math.ceil(n/2),gX=80,gap=28,cw=(W-gX*2-gap)/2,top=topY+(story?150:128),avail=H-top-(story?250:180),
      ch=Math.min(cw*1.45,(avail-gap*(rows-1))/rows),gY=top+Math.max(0,(avail-(rows*ch+gap*(rows-1)))/2);
    for(let i=0;i<n;i++){const it=show[i],last=i===n-1&&n%2===1,cx=last?(W-cw)/2:gX+(i%2)*(cw+gap),cy=gY+Math.floor(i/2)*(ch+gap),col=it.color||CAT[it.cat]||C.ink,img=noPhoto?null:await loadImg(it.photo);
      box(x,cx,cy,cw,ch,30,col,0,9);x.save();rr(x,cx,cy,cw,ch,30);x.clip();
      if(img)cover(x,img,cx,cy,cw,ch);else{stripes(x,cx,cy,cw,ch);drawIcon(x,it.icon||ICONS[it.cat],cx+cw/2,cy+ch/2-40,7,"#fff")}
      const g=x.createLinearGradient(0,cy+ch-170,0,cy+ch);g.addColorStop(0,"rgba(20,28,60,0)");g.addColorStop(1,"rgba(20,28,60,.85)");x.fillStyle=g;x.fillRect(cx,cy+ch-170,cw,170);
      x.fillStyle="#fff";x.textAlign="left";x.textBaseline="alphabetic";const f=fit(x,it.name,"400",DISP,38,26,cw-44,1);x.fillText(f.l[0]||"",cx+22,cy+ch-58);
      x.font="700 25px "+BODY;x.fillText(it.region||"",cx+22,cy+ch-22);x.restore();x.lineWidth=7;x.strokeStyle=C.ink;rr(x,cx,cy,cw,ch,30);x.stroke();
      x.fillStyle="#fff";x.beginPath();x.arc(cx+cw-44,cy+44,27,0,Math.PI*2);x.fill();x.lineWidth=4;x.strokeStyle=C.ink;x.stroke();heart(x,cx+cw-44,cy+45,1.9,C.heart)}
    if(items.length>n){x.font="900 32px "+BODY;x.fillStyle=C.ink;x.textAlign="center";x.textBaseline="top";x.fillText("ほか "+(items.length-n)+" か所",W/2,gY+rows*(ch+gap)+4)}
    foot(x,W,H-(story?100:58));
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
