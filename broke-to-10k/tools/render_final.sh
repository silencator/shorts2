#!/bin/bash
# Final render: 12 chunks of 390 frames @60fps, 4 at a time. Run again to resume: finished chunks are skipped.
cd "$(dirname "$0")/.."; mkdir -p out/chunks logs; rm -f logs/done
seq 0 11 | xargs -P4 -I{} bash -c 'k={}; [ -s out/chunks/c$k.mp4 ] && exit 0
  node render.mjs --video --from=$(python3 -c "print($k*6.5)") --to=$(python3 -c "print(($k+1)*6.5)") --fps=60 --n=4 --msaa=0 --crf=10 --out=out/chunks/tmp$k.mp4 > logs/c$k.log 2>&1 && mv out/chunks/tmp$k.mp4 out/chunks/c$k.mp4'
echo ALLDONE > logs/done
