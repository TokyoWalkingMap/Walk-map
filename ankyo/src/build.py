# 暗渠さんぽ — data.js を作る
# 入力: tun.json（rd.py: Overture base/water のうち tunnel 等の水路）, seg.json（seg.py: 名前に緑道などを含む道）
# どちらも OpenStreetMap 由来（Overture Maps release 2026-12-16.0）
import json,sys,math
from shapely import wkt,wkb
from shapely.geometry import LineString,MultiLineString
from shapely.ops import linemerge
from rivers import RIVERS
tun=json.load(open(sys.argv[1]));seg=json.load(open(sys.argv[2]))
B=(35.52,139.50,35.83,139.95)
def lines(g):
    return list(g.geoms) if g.geom_type=='MultiLineString' else [g] if g.geom_type=='LineString' else []
def meters(l):
    c=math.cos(math.radians(35.68));p=list(l.coords)
    return sum(math.hypot((p[i+1][0]-p[i][0])*c,p[i+1][1]-p[i][1]) for i in range(len(p)-1))*111320
def pack(ls):
    m=linemerge(MultiLineString(ls)) if len(ls)>1 else ls[0]
    out=[]
    for l in lines(m):
        l=l.simplify(0.00003)
        out.append([[round(y,5),round(x,5)] for x,y in l.coords])
    return out
W=[];
for r in tun:
    if r['tags'].get('tunnel') not in('culvert','yes'): continue
    n=r['name'] or r['tags'].get('name') or ''
    for l in lines(wkt.loads(r['wkt'])): W.append((n,r['cls'],l))
S=[]
for r in seg:
    for l in lines(wkb.loads(bytes.fromhex(r['g']))): S.append((r['name'],l))
used=set();out=[]
for R in RIVERS:
    wl=[l for n,c,l in W if n in R['w']];sl=[l for n,l in S if n in R.get('s',[])]
    for n,c,l in W:
        if n in R['w']: used.add(n)
    if not wl and not sl: print('no line',R['name']);continue
    allp=[p for l in wl+sl for p in l.coords]
    ys=[p[1] for p in allp];xs=[p[0] for p in allp]
    o={k:R[k] for k in R if k not in('w','s')}
    o['w']=pack(wl) if wl else [];o['s']=pack(sl) if sl else []
    o['km']=round(sum(meters(l) for l in (wl or sl))/1000,1)
    o['bb']=[round(min(ys),4),round(min(xs),4),round(max(ys),4),round(max(xs),4)]
    out.append(o);print(R['name'],len(wl),len(sl),o['km'])
oth=[]
for n,c,l in W:
    if n in used or c not in('stream','river','canal'): continue
    if meters(l)<80: continue
    oth.append(l)
othp=pack(oth)
print('other',len(othp))
js='// 暗渠さんぽ — データ（© OpenStreetMap contributors, ODbL / Overture Maps 経由）\n// 作り方: src/README.md\n'
js+='var ANKYO='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n'
js+='var ANKYO_OTHER='+json.dumps(othp,separators=(',',':'))+';\n'
open(sys.argv[3],'w').write(js)
