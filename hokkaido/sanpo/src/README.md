# 北海道 土木建築散歩 — データと地図の作り方

- `spots.py` … 名所の一覧（名前・分類・年・解説・緯度経度）。座標は国土地理院の注記と Overture Maps の施設の位置（名前が一致したもの）で補正。一致しなかったものは概算を含む
- `mkdata.py` … `spots.py` から `../data.js` を作る（`python3 src/mkdata.py`、`hokkaido/sanpo` で実行）
- `areas.json` … 地図の定義（key, bbox=[南,西,北,東], z=タイルの縮尺）。`overview` は全体図。作り方は九州版の src/README.md と同じ（`kyushu/sanpo/src/areas.mjs`）
- 名所は `spots.py` の末尾に足す（id は配列の順番。途中に入れると撮った写真とずれる）
- ダムの行は国土数値情報（ダム）の値から解説を作っている
