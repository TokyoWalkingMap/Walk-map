import fsspec,pyarrow.parquet as pq,json,re
import pyarrow.compute as pc
base='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
B=(139.50,35.52,139.95,35.83)
RG=json.load(open('rg_segment.json'));fs=fsspec.filesystem('https');rows=[];files={}
pat=re.compile(r'緑道|暗渠|遊歩道|親水|川|堀|用水|上水|せせらぎ|へび道|よみせ')
for i,(k,g,b,n) in enumerate(RG):
    if k not in files: files[k]=pq.ParquetFile(fs.open(base+k,block_size=2**22))
    t=files[k].read_row_group(g,columns=['names','class','geometry','bbox'])
    nm=t.column('names').combine_chunks().field('primary')
    m=pc.match_substring_regex(nm,r'緑道|暗渠|遊歩道|親水|せせらぎ|へび道|よみせ|川跡|水路')
    m=pc.fill_null(m,False)
    t2=t.filter(m)
    for r in t2.to_pylist():
        bb=r['bbox']
        if bb['xmax']<B[0] or bb['xmin']>B[2] or bb['ymax']<B[1] or bb['ymin']>B[3]: continue
        rows.append({'name':r['names']['primary'],'cls':r['class'],'g':r['geometry'].hex()})
    print(i,len(rows),flush=True)
json.dump(rows,open('seg.json','w'),ensure_ascii=False)
