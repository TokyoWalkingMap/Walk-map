import sys,os,json,math
sys.path.insert(0,os.path.dirname(__file__)); from spots import S
from alt import ALT,tile,dist,T
DROP={"轟橋","聖橋","雄亀滝橋","石塘（いしども）","豊稔池ダム","明正井路一号幹線一号拱石橋"}
# 名前: (緯度,経度,確かさ, 新しい名前 or None)  確かさ 1=国の橋データ・地図注記で確認 2=近くの注記・橋から推定 3=概算
FIX={
"日本橋":(35.6841,139.7744,1,None),
"常盤橋":(35.6863,139.7713,2,"常磐橋"),
"眼鏡橋（長崎）":(32.7472,129.8801,1,None),
"諫早眼鏡橋":(32.8456,130.0537,1,None),
"秋月目鏡橋":(33.4679,130.6863,1,None),
"耶馬渓橋（オランダ橋）":(33.5031,131.1700,1,"耶馬溪橋（オランダ橋）"),
"羅漢寺橋":(33.4920,131.1691,1,None),
"虹澗橋":(33.01139,131.63444,1,None),
"霊台橋":(32.6294,130.8881,1,None),
"通潤橋":(32.6816,130.9940,1,None),
"二俣橋":(32.6236,130.8165,1,None),
"石井樋":(33.3015,130.2785,2,None),
"鼻ぐり井手":(32.8513,130.8312,2,None),
"羽根谷だんだん堰堤":(35.2172,136.5960,2,None),
"吉良川の町並み（いしぐろ）":(33.3360,134.0900,2,None),
"蕨野の棚田":(33.3010,130.0340,2,None),
"丸山千枚田":(33.8720,135.9600,2,None),
"布引五本松堰堤":(34.7098,135.1880,2,None),
"神子元島灯台":(34.5742,138.9416,1,None),
"鎧堰堤":(34.9297,135.9628,2,None),
"大坂城石垣石切丁場跡（小豆島）":(34.5105,134.3482,1,None),
"星野村の石積みの棚田（広内・上原地区）":(33.2690,130.7520,2,None),
"甲府城（舞鶴城公園）":(35.6664,138.5713,1,None),
"小諸城（懐古園）":(36.3277,138.4169,1,None),
"伊賀上野城":(34.7705,136.1284,1,None),
"鹿児島城（鶴丸城）跡":(31.5988,130.5546,1,None),
"潮吹き防波堤":(34.9667,136.6339,3,None),
"岩村城跡":(35.3639,137.4389,3,None),
"角島灯台":(34.3536,130.8556,2,None),
"大谷石地下採掘場跡（大谷資料館）":(36.6006,139.8250,2,None),
}
def nearest(s):
    keys=[s[0]]+ALT.get(s[1],[])
    x,y=tile(s[3],s[4]);best=None
    for dx in range(-3,4):
        for dy in range(-3,4):
            p=f'{T}/{x+dx}_{y+dy}.json'
            if not os.path.exists(p): continue
            for knj,ctg,(fl,fa) in json.load(open(p)):
                if any(k in knj for k in keys):
                    d=dist(s[3],s[4],fa,fl)
                    if best is None or d<best: best=d
    return best
out=[];accs={}
for s in S:
    k,name,cat,lat,lon,pref,yr,meth,desig,desc=s
    if name in DROP: continue
    if name in FIX:
        lat,lon,acc,nn=FIX[name]; name=nn or name
    else:
        d=nearest(s); acc=1 if d is not None and d<=500 else 2 if d is not None and d<=1000 else 3
    accs[acc]=accs.get(acc,0)+1
    out.append([name,cat,round(lat,5),round(lon,5),pref,yr,meth,desig,desc,acc])
print(len(out),accs)
for o in out:
    if o[-1]==3: print('  概算:',o[0])
open('/tmp/ishi/data.js','w').write('// 全国 石組みマップ — 名所データ（src/spots.py から src/build.py で作る）\n// [名前,分類,緯度,経度,都道府県,年代,積み方,指定,説明,位置の確かさ(1確認/2推定/3概算)]\nconst ISHI='+json.dumps(out,ensure_ascii=False,separators=(',',':')).replace('],[','],\n[')+';\n')
