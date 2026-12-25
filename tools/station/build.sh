#!/usr/bin/env bash
# يبني المحطة: خامات، خبز ببلندر، ضغط. الرقم = عينات الضوء (٢٥٦ نهائي، ١٦ للتجربة).
# بلندر كمكتبة بايثون: python3.13 -m venv .venv && .venv/bin/pip install bpy==5.3.1 pillow
set -e
cd "$(dirname "$0")"
py="${BLENDER_PY:-.venv/bin/python}"
python3 textures.py
"$py" bake.py "${1:-256}"
"$py" pack.py
