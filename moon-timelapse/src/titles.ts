// The title is drawn to a 2D canvas, then lit by the shader so it glows and reflects in the water.
const TITLE = {top: 'FULL MOON', sub: 'T I M E  L A P S E', from: 22.4, y: 0.175, size: 118};
const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const drawTitles = (c: HTMLCanvasElement, t: number) => {
  const g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  if (t < TITLE.from) return;
  const letters = [...TITLE.top], sp = 16 + 5 * clamp((t - TITLE.from) / 5.5);  // slow cinematic tracking-out
  g.textAlign = 'left'; g.font = `500 ${TITLE.size}px Cormorant`;
  const ws = letters.map((x) => g.measureText(x).width + sp);
  let x = c.width / 2 - (ws.reduce((a, b) => a + b, 0) - sp) / 2; const y = c.height * TITLE.y;
  letters.forEach((ch, i) => {
    const p = clamp((t - TITLE.from - i * 0.09) / 1.1), e = 1 - Math.pow(1 - p, 3);
    g.filter = p < 1 ? `blur(${(1 - e) * 14}px)` : 'none';
    g.fillStyle = `rgba(255,255,255,${e})`; g.fillText(ch, x, y + (1 - e) * 22); x += ws[i];
  });
  g.filter = 'none';
  const q = clamp((t - TITLE.from - 1.2) / 1.2);
  g.textAlign = 'center'; g.font = '500 36px Cormorant'; g.fillStyle = `rgba(255,255,255,${q * 0.9})`;
  g.fillText(TITLE.sub, c.width / 2, y + 74);
};
