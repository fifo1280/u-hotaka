#!/bin/bash
# Rebuilds assets/models/hair2.glb: 28 hair shapes in four parallel processes, joined and quantised.
# PY = python with bpy, numpy and scikit-image; WORK = scratch folder. pack.mjs and join.mjs need @gltf-transform installed.
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"; PY="${PY:-python3}"; WORK="${WORK:-/tmp/hair2}"; mkdir -p "$WORK"; cd "$HERE"
for i in 0 1 2 3; do OUT="$WORK/h2_$i.glb" PART=$i/4 OMP_NUM_THREADS=1 "$PY" hair2.py > "$WORK/h2_$i.log" 2>&1 & done; wait
node join.mjs "$WORK/h2.glb" "$WORK"/h2_{0,1,2,3}.glb
node pack.mjs "$WORK/h2.glb" "$HERE/../../assets/models/hair2.glb"
