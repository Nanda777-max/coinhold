#!/bin/sh
# whole campaign, one process per level: sh test/bal.sh [skill] [seeds]
D="${TMPDIR:-/tmp}/bal_$$"; mkdir -p "$D"
R="1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19"
for l in $R; do node test/balance.mjs "${1:-0.8}" "${2:-3}" "$l" "$l" > "$D/$l.txt" & done; wait
for l in $R; do cat "$D/$l.txt"; done; rm -r "$D"
