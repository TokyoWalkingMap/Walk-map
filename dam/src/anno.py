import shapefile, math, json, os, concurrent.futures as cf, urllib.request, ssl
r=shapefile.Reader('/tmp/dam/zip/W01-14-g_Dam',encoding='cp932')
recs=[(s.points[0],rec) for s,rec in zip(r.shapes(),r.records())]
def tile(lat,lon,z=15):
    n=2**z;x=int((lon+180)/360*n);y=int((1-math.log(math.tan(math.radians(lat))+1/math.cos(math.radians(lat)))/math.pi)/2*n);return x,y
need=set()
for (lon,lat),rec in recs:
    x,y=tile(lat,lon); R=2 if rec[13]>=3 else 1
    for dx in range(-R,R+1):
        for dy in range(-R,R+1): need.add((x+dx,y+dy))
print(len(need))
def get(t):
    p=f'/tmp/damwork/tiles/{t[0]}_{t[1]}.json'
    if os.path.exists(p): return
    url=f'https://cyberjapandata.gsi.go.jp/xyz/experimental_anno/15/{t[0]}/{t[1]}.geojson'
    for i in range(3):
        try:
            with urllib.request.urlopen(url,timeout=30) as f: data=f.read()
            feats=[f for f in json.loads(data)['features'] if 'ダム' in f['properties'].get('annoCtg','') or 'ダム' in f['properties'].get('knj','') or '堰' in f['properties'].get('knj','')]
            json.dump(feats,open(p,'w'),ensure_ascii=False);return
        except urllib.error.HTTPError as e:
            if e.code==404: open(p,'w').write('[]');return
        except Exception as e: pass
with cf.ThreadPoolExecutor(12) as ex: list(ex.map(get,need))
print('done',len(os.listdir('/tmp/damwork/tiles')))
