import shapefile, math, json, os, re, collections, sys
r=shapefile.Reader('/tmp/dam/zip/W01-14-g_Dam',encoding='cp932')
def tile(lat,lon,z=15):
    n=2**z;x=int((lon+180)/360*n);y=int((1-math.log(math.tan(math.radians(lat))+1/math.cos(math.radians(lat)))/math.pi)/2*n);return x,y
def dist(a,b,c,d):
    return 6371000*2*math.asin(math.sqrt(math.sin(math.radians(c-a)/2)**2+math.cos(math.radians(a))*math.cos(math.radians(c))*math.sin(math.radians(d-b)/2)**2))
def norm(s):
    s=s.replace('　','').replace(' ','')
    s=re.sub(r'[（(].*?[）)]','',s)
    return s
cache={}
def feats(t):
    if t not in cache:
        p=f'/tmp/damwork/tiles/{t[0]}_{t[1]}.json'
        cache[t]=json.load(open(p)) if os.path.exists(p) else None
    return cache[t]
out=[];stats=collections.Counter();l1=[];missing=0
for s,rec in zip(r.shapes(),r.records()):
    lon,lat=s.points[0]
    name,code,sys_,river,typ,purp,H,Lc,V,S,op,yr,addr,acc=rec
    n=norm(name)
    x,y=tile(lat,lon);R=2 if acc>=3 else 1
    best=None
    for dx in range(-R,R+1):
        for dy in range(-R,R+1):
            F=feats((x+dx,y+dy))
            if F is None: missing+=1;continue
            for f in F:
                k=norm(f['properties'].get('knj',''))
                if 'ダム' not in f['properties'].get('annoCtg','') and not k.endswith('ダム'): continue
                if k in (n, n+'ダム', n+'堰堤') or (n.endswith('ダム') and k==n):
                    fl,fa=f['geometry']['coordinates'][:2]
                    d=dist(lat,lon,fa,fl)
                    if best is None or d<best[0]: best=(d,fa,fl)
    flag=acc  # 1-5 original accuracy level
    plat,plon=lat,lon
    if best:
        if acc==1: l1.append(best[0])
        lim={1:0,2:1500,3:3000,4:3000,5:3000}[acc]
        if acc>=2 and best[0]<=lim:
            plat,plon=best[1],best[2];flag=10+acc;stats['moved',acc]+=1
            stats['movedist']+=best[0]
    stats['acc',acc]+=1
    if best: stats['matched',acc]+=1
    ynum=None
    if re.fullmatch(r'\d{4}',yr): ynum=int(yr)
    yrs=yr if yr not in('-','') else ''
    out.append([name,round(plat,6),round(plon,6),int(typ) if typ.isdigit() else 0,purp if purp!='-' else '',H or 0,Lc or 0,V or 0,S or 0,op if op!='-' else '',ynum if ynum else (yrs or None),addr,river if river!='-' else '',sys_ if sys_!='-' else '',flag,code])
l1.sort()
print('missing tiles',missing, 'level1 matched',len(l1),'median offset',l1[len(l1)//2] if l1 else None,'p90',l1[int(len(l1)*.9)] if l1 else None)
for k,v in sorted(stats.items(),key=str): print(k,v)
json.dump(out,open('/tmp/damwork/dams.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(out), os.path.getsize('/tmp/damwork/dams.json'))
