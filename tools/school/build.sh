#!/usr/bin/env bash
# يبني المدرسة: خامات، خبز ببلندر، ضغط. الرقم = عينات الضوء (١٩٢ نهائي، ١٢ للتجربة). BLENDER_PY نفس مال المحطة.
set -e
cd "$(dirname "$0")"
py="${BLENDER_PY:-../station/.venv/bin/python}"
python3 textures.py
"$py" bake.py "${1:-192}"
"$py" pack.py
