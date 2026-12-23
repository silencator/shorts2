#!/bin/bash
# contact sheet: tools/sheet.sh dir out.jpg cols
montage "$1"/t*.png -resize 420x -tile ${3:-6}x -geometry +6+6 -background '#222' -fill white -label '%t' "$2" 2>/dev/null || python3 - "$1" "$2" "${3:-6}" <<'P'
import sys,glob; from PIL import Image,ImageDraw
f=sorted(glob.glob(sys.argv[1]+'/t*.png')); n=int(sys.argv[3]); w,h=330,587; r=-(-len(f)//n); S=Image.new('RGB',(n*(w+6),r*(h+6)))
for i,p in enumerate(f):
    m=Image.open(p).convert('RGB').resize((w,h)); ImageDraw.Draw(m).text((230,4),p.split('/')[-1][1:-4],fill='yellow'); S.paste(m,(i%n*(w+6),i//n*(h+6)))
S.save(sys.argv[2],quality=88)
P
