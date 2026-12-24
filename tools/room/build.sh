#!/usr/bin/env bash
# يبني الغرفة من author.html ويخبز ضوءها بتتبع الأشعة. الرقم = عدد الأشعة لكل نقطة (٣٢٤ نهائي حوالي ٤ دقايق، ٣٦ للتجربة السريعة).
set -e
cd "$(dirname "$0")"
python3 author.py
gcc -O3 -march=native -ffast-math -fopenmp bake.c -o bake -lm
./bake "${1:-324}"
python3 pack.py
