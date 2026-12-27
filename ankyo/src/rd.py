import fsspec,pyarrow.parquet as pq,json,sys
from shapely import wkb
base='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
B=(139.50,35.52,139.95,35.83)
RG=json.load(open('rg_water.json'));fs=fsspec.filesystem('https');rows=[]
for k,g,b,n in RG:
    t=pq.ParquetFile(fs.open(base+k,block_size=2**21)).read_row_group(g,columns=['names','class','subtype','source_tags','level','geometry','bbox'])
    d=t.to_pylist()
    for r in d:
        bb=r['bbox']
        if bb['xmax']<B[0] or bb['xmin']>B[2] or bb['ymax']<B[1] or bb['ymin']>B[3]: continue
        st=dict(r['source_tags'] or [])
        if 'tunnel' in st or (r['level'] or 0)<0 or st.get('layer','0').startswith('-'):
            gm=wkb.loads(r['geometry'])
            if gm.geom_type not in('LineString','MultiLineString'): continue
            rows.append({'name':(r['names'] or {}).get('primary'),'cls':r['class'],'tags':st,'wkt':gm.wkt})
    print(k[-30:],g,len(rows),flush=True)
json.dump(rows,open('tun.json','w'),ensure_ascii=False)
