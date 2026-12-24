#!/bin/bash
# stills.sh outdir f1 f2 ...   (renders listed frames with one browser each batch)
o=$1; shift; mkdir -p $o
for f in "$@"; do npx remotion still /tmp/claude-0/s/805996175946/scratchpad/build Reel $o/$f.jpg --frame=$f --gl=swangle --browser-executable=/opt/pw-browsers/chromium_headless_shell --log=error; done
