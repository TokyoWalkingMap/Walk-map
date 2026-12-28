import openpyxl, json, re, collections, unicodedata
wb=openpyxl.load_workbook('/tmp/dc/damcard_261001_update_v2.xlsx',data_only=True);ws=wb.active
rows=[r for r in ws.iter_rows(min_row=4,values_only=True) if r[0] is not None and r[3]]
D=json.load(open('/tmp/damwork/dams.json'))
def nz(s): return unicodedata.normalize('NFKC',str(s or '')).replace(' ','').replace('\u3000','')
def base(n):
    n=nz(n).replace('\n',''); n=re.sub(r'[（(\[].*?[）)\]]','',n)
    for a,b in (('第1','第一'),('第2','第二'),('第3','第三'),('ケ','ヶ'),('ヵ','ヶ')): n=n.replace(a,b)
    n=re.sub(r'(ダム|堰|堰堤)$','',n); return ALIAS.get(n,n)
pref=lambda a: (re.match(r'^(北海道|.+?[都府県])',nz(a)) or [None,''])[1] if a else ''
ALIAS={'阿蘇立野':'立野','最上小国川流水型':'最上小国川','ななせ':'大分川','パシフィックコンサルタンツ長沼':'長沼','雨竜第二再開発中':'雨竜第二','雞知':'鶏知','耶馬渓':'耶馬溪','平荘':'平荘第一','権現':'権現第一'}
idx=collections.defaultdict(list)
for i,d in enumerate(D): idx[base(d[0])].append(i)
res=[];un=[]
for r in rows:
    no,sys_,riv,name,ver,place,time,pf,addr,url=r[:10]
    b=base(name);c=idx.get(b,[])
    pfn=nz(pf)
    c2=[i for i in c if pref(D[i][11]).startswith(pfn[:2])] or c
    if len(c2)>1:
        c3=[i for i in c2 if nz(D[i][12])==nz(riv) or nz(D[i][13])==nz(sys_)] 
        c2=c3 or c2
    if len(c2)>1:  # prefer 再 / newest
        c2=sorted(c2,key=lambda i:(('再' in D[i][0]) , D[i][10] if isinstance(D[i][10],int) else 9999),reverse=True)[:1]
    if not c2:
        c2=[i for i,d in enumerate(D) if pref(d[11]).startswith(pfn[:2]) and len(b)>=2 and (base(d[0]).startswith(b) or b.startswith(base(d[0])) and len(base(d[0]))>=2) and (nz(d[12])==nz(riv) or nz(d[13])==nz(sys_))]
        if len(c2)!=1 or '田代' in b: c2=[]
        else: print('fuzzy',name.replace(chr(10),''),'->',D[c2[0]][0])
    rec=dict(no=no,name=nz(name).replace('\n',''),ver=ver,place=str(place or '').strip(),time=str(time or '').strip(),pref=pfn,addr=str(addr or '').strip(),url=str(url or '').strip(),sys=nz(sys_),river=nz(riv))
    if c2: rec['code']=D[c2[0]][15];res.append(rec)
    else: un.append(rec)
print(len(rows),'matched',len(res),'unmatched',len(un))
for u in un: print(u['no'],u['name'],u['pref'],u['river'])
json.dump({'matched':res,'unmatched':un},open('/tmp/damwork/cards.json','w'),ensure_ascii=False)
