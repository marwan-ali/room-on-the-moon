#!/usr/bin/env bash
# يولّد تضاريس القمر والأفق ويخبز ضوءها، ويرسم الأرض. حوالي دقيقة ونص.
set -e
cd "$(dirname "$0")"
gcc -O3 -march=native -ffast-math -fopenmp moon.c -o moon -lm
./moon
python3 pack.py
python3 earth.py
