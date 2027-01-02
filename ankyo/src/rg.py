import fsspec,pyarrow.parquet as pq,re,subprocess,json,sys
rel='2026-12-16.0';theme=sys.argv[1]
B=(139.50,35.52,139.95,35.83)
base='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
xml=subprocess.run(['curl','-s',base+f'?list-type=2&prefix=release/{rel}/{theme}/'],capture_output=True,text=True).stdout
keys=re.findall(r'<Key>([^<]+\.parquet)</Key>',xml)
fs=fsspec.filesystem('https');out=[]
for k in keys:
    f=pq.ParquetFile(fs.open(base+k,block_size=2**20));md=f.metadata
    idx={md.row_group(0).column(i).path_in_schema:i for i in range(md.num_columns)}
    xi,yi,xa,ya=[idx[f'bbox.{c}'] for c in ('xmin','ymin','xmax','ymax')]
    for g in range(md.num_row_groups):
        rg=md.row_group(g);st=lambda i:rg.column(i).statistics
        b=(st(xi).min,st(yi).min,st(xa).max,st(ya).max)
        if b[2]>=B[0] and b[0]<=B[2] and b[3]>=B[1] and b[1]<=B[3]: out.append([k,g,b,rg.num_rows])
print(theme,len(keys),len(out))
json.dump(out,open('rg_'+theme.split('=')[-1]+'.json','w'))
print(f.schema_arrow)
