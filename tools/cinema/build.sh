#!/usr/bin/env bash
# يبني ممرات السينما: رسم، خبز ضوء، ضغط. الرقم = عدد الأشعة لكل نقطة (١٤٤ نهائي، ١٦ للتجربة). بعده أرقام العقود إذا تريد بعضها بس.
# البوسترات الحرة لازم تكون نازلة قبلها: python3 fetch.py
set -e
cd "$(dirname "$0")"
rays="${1:-144}"; shift || true; eras="${*:-0 1 2 3 4 5 6}"
python3 author.py $eras
gcc -O3 -march=native -ffast-math -fopenmp bake.c -o bake -lm
for e in $eras; do ./bake "$e" "$rays"; done
python3 pack.py $eras
