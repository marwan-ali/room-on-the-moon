#!/usr/bin/env bash
# يقص من «رحلة إلى القمر» (ميلييس، ١٩٠٢، ملك عام) مشاهد المدفع والقمر والنزول وشروق الأرض، ويضغطها للموبايل.
# بلا صوت أبداً: الموسيقى المركبة على النسخ الحديثة مو ملك عام. الاستعمال: ./voyage.sh [ملف نازل]
set -e
cd "$(dirname "$0")"
name='Le_Voyage_dans_la_Lune_%281902%29.webm'; film="${1:-posters/voyage-full.webm}"
[ -f "$film" ] || curl -fL --retry 8 --retry-delay 20 -A 'poster-license-check/1.0' -o "$film" "https://upload.wikimedia.org/wikipedia/commons/transcoded/6/6d/$name/$name.480p.vp9.webm"
ffmpeg -v error -y -ss "${FROM:-324.3}" -to "${TO:-509.5}" -i "$film" -an -map_metadata -1 -vf "scale=480:360,hqdn3d=6:4:9:9,format=yuv420p" \
  -c:v libvpx-vp9 -b:v 260k -maxrate 420k -bufsize 1M -g 240 -row-mt 1 -tile-columns 1 -threads 4 -deadline good -cpu-used 4 ../../assets/cinema/voyage.webm
ls -la ../../assets/cinema/voyage.webm
