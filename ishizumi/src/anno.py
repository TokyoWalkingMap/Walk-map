import sys,math,json,os,urllib.request,concurrent.futures as cf
sys.path.insert(0,os.path.dirname(__file__)); from spots import S
T='/tmp/ishi/tiles';os.makedirs(T,exist_ok=True)
def tile(lat,lon,z=15):
    n=2**z;x=int((lon+180)/360*n);y=int((1-math.log(math.tan(math.radians(lat))+1/math.cos(math.radians(lat)))/math.pi)/2*n);return x,y
need=set()
for s in S:
    x,y=tile(s[3],s[4])
    for dx in range(-3,4):
        for dy in range(-3,4): need.add((x+dx,y+dy))
def get(t):
    p=f'{T}/{t[0]}_{t[1]}.json'
    if os.path.exists(p): return
    url=f'https://cyberjapandata.gsi.go.jp/xyz/experimental_anno/15/{t[0]}/{t[1]}.geojson'
    for i in range(3):
        try:
            with urllib.request.urlopen(url,timeout=30) as f: d=json.loads(f.read())
            json.dump([[f['properties'].get('knj',''),f['properties'].get('annoCtg',''),f['geometry']['coordinates'][:2]] for f in d['features'] if f['geometry']['type']=='Point'],open(p,'w'),ensure_ascii=False);return
        except urllib.error.HTTPError as e:
            if e.code==404: open(p,'w').write('[]');return
        except Exception as e: pass
print(len(need))
with cf.ThreadPoolExecutor(16) as ex: list(ex.map(get,need))
print(len(os.listdir(T)))
