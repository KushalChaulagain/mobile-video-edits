# Full Moon time-lapse

28 s, 1080x1920, 30 fps. A dark handheld phone clip rebuilt as a cinematic moon time-lapse.

- `tools/register.py`, `tools/stack.py`, `tools/plates.py`: align all frames, merge them into a clean night plate, write one plate per output frame
- `tools/music.py`: original synthesised score (`public/music.wav`)
- `src/`: Remotion composition; `camera.ts` = shots and moon path, `shader.ts` = sky, clouds, water, grade, `titles.ts` = title

Rebuild (Python needs numpy, scipy, opencv-python-headless):

    npm install && mkdir -p work
    python3 tools/register.py CLIP.mp4 work && python3 tools/stack.py work
    python3 tools/plates.py work public/plates 0 1
    npx remotion render src/index.ts Reel out/full-moon-timelapse.mp4 --gl=swangle

The moon surface map is `moon_1024.jpg` from the three.js examples.
