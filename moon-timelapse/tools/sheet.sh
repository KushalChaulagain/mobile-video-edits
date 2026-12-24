#!/bin/bash
# sheet.sh workdir out.jpg six frames -> contact sheet
S=$1; o=$2; shift 2; a=($@)
"$(dirname $0)/stills.sh" $S/st ${a[@]:0:3} & "$(dirname $0)/stills.sh" $S/st ${a[@]:3:3} & wait
ffmpeg -v error -y $(for f in "$@"; do echo -i $S/st/$f.jpg; done) -filter_complex "$(for i in 0 1 2 3 4 5; do echo -n "[$i]scale=600:-1[a$i];"; done)[a0][a1][a2][a3][a4][a5]xstack=inputs=6:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0" $o
