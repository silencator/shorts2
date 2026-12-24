#!/bin/bash
# Final render: 12 chunks of 390 frames @60fps, 4 at a time. Run again to resume: finished chunks are skipped.
cd "$(dirname "$0")/.."; mkdir -p out/chunks logs; rm -f logs/done; export L=${1:-6.5}   # seconds per chunk: 6.5 = day 1 (78 s), 5.8 = day 2 (69.6 s)
seq 0 11 | xargs -P4 -I{} bash -c 'k={}; [ -s out/chunks/c$k.mp4 ] && exit 0
  node render.mjs --video --from=$(python3 -c "print($k*$L)") --to=$(python3 -c "print(($k+1)*$L)") --fps=60 --n=4 --msaa=0 --crf=10 --out=out/chunks/tmp$k.mp4 > logs/c$k.log 2>&1 && mv out/chunks/tmp$k.mp4 out/chunks/c$k.mp4'
echo ALLDONE > logs/done
