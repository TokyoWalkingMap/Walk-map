# 暗渠さんぽ — データの作り方

出典: Overture Maps（release 2026-12-16.0、OpenStreetMap 由来、ODbL）。overpass-api.de はこの作業環境から接続が切れるため Overture の parquet を HTTP Range で読んでいる。

```
pip install pyarrow fsspec aiohttp shapely
python3 rg.py theme=base/type=water            # 東京付近の row group 一覧 → rg_water.json
python3 rd.py                                   # tunnel=culvert 等の水路 → tun.json
python3 rg.py theme=transportation/type=segment # → rg_segment.json
python3 seg.py                                  # 名前に緑道・遊歩道などを含む道 → seg.json
python3 build.py tun.json seg.json ../data.js
```

- 収録する川と解説は `rivers.py`（w = 水路の名前、s = 上を通る緑道の名前、完全一致）。
- 収録外の暗渠（stream/river/canal、80m 以上）は `ANKYO_OTHER` として細い点線で出す。
- data.js を変えたら index.html の `?v=` も変える。
- 利用者が記した線・しるしは localStorage `ankyo-mine`、「歩いた」は `ankyo-walked`。
