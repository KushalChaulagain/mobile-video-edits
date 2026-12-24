# Moon edit

16 s, 1080x1920, 60 fps, 150 BPM. A dark handheld phone clip turned into a beat-synced phonk moon edit.

- `tools/register.py`, `tools/stack.py`, `tools/plates.py`: align all frames of the clip, merge them into a clean night plate, write the footage plates
- `tools/music.py`: original synthesised phonk track (`public/music.wav`); the vocal comes from `flite -voice rms -t "let him cook" -o vox.wav`
- `src/camera.ts`: the choreography, beat by beat. Change shots, colours and hits here
- `src/shader.ts`: moon, eclipse, clouds, star trails, lake, zoom blur, RGB split, shockwave, split panels

Rebuild (Python needs numpy, scipy, opencv-python-headless):

    npm install && mkdir -p work
    python3 tools/register.py CLIP.mp4 work && python3 tools/stack.py work
    python3 tools/plates.py work public/plates 0 1
    npm run render

The moon map (`public/moon.jpg`) is from the Stellarium project's textures.
