import json,urllib.request,sys,os
pref=sys.argv[1];out=[];off=0
while True:
    u=f'https://road-structures-db.mlit.go.jp/xROAD/api/v1/bridges?pref={pref}&limit=5000&offset={off}'
    d=json.loads(urllib.request.urlopen(u,timeout=120).read())
    r=d['result'];out+= [[x['syogen']['shisetsu']['meisyou'],x['syogen']['ichi']['ido'],x['syogen']['ichi']['keido'],x['syogen']['kasetsu_nendo'],x['syogen']['gyousei_kuiki']['shikuchouson_mei']] for x in r]
    off+=5000
    if off>=d['resultset']['count'] or not r: break
json.dump(out,open(f'/tmp/ishi/xroad/{pref}.json','w'),ensure_ascii=False);print(pref,len(out))
