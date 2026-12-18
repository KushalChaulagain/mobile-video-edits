import json, sys
p = sys.argv[1]; plan = json.load(open(p)); W, H = 1080, 1920
starts = [0.0, 2.3, 4.0, 7.7, 10.8, 12.9, 14.4, 17.1, 19.6, 22.2, 24.3, 25.4]   # clip starts (cutlist)
joins = [s + 0.15 for s in starts[1:]]                                          # middle of each 0.3 s dissolve
plan["speaker"] = {"mode": "full", "focusX": 0.5, "focusY": 0.5, "backdrop": "video", "push": 0.03, "zooms": [
    # punch-ins on key beats, alternating 1.12 / 1.07, >= 2.4 s apart
    {"start": 5.2, "end": 7.85, "scale": 1.12},
    {"start": 11.0, "end": 12.8, "scale": 1.07},
    {"start": 15.3, "end": 17.0, "scale": 1.12},
    {"start": 23.0, "end": 24.2, "scale": 1.07},
    {"start": 26.6, "end": 30.0, "scale": 1.08}]}
plan["matte"] = None
plan["theme"]["css"] = """
.rr-cap .anim { font: 800 88px 'Inter','Mukta',sans-serif; color: #fff; letter-spacing: -.025em; line-height: 1.02; text-align: center;
  text-shadow: 0 0 26px rgba(120,60,255,.75), 0 5px 0 rgba(30,8,70,.85), 0 10px 34px rgba(0,0,0,.7); }
.rr-cap em { font-family: 'Instrument Serif','Rozha One',serif; font-style: italic; font-weight: 400; font-size: 1.22em; letter-spacing: 0;
  color: #E9DCFF; text-shadow: 0 0 30px rgba(183,140,255,.95), 0 6px 30px rgba(0,0,0,.6); }
.rr-hook .anim { font-size: 104px; }
.rr-tint { background: linear-gradient(180deg, rgba(40,10,90,.38) 0%, rgba(13,5,24,0) 30%, rgba(13,5,24,0) 55%, rgba(40,10,100,.55) 100%); }
.gr-note .anim { font-size: 40px; padding: 22px 30px 16px; }
"""
E = []
# violet glass-ribbon atmosphere over the footage
E.append({"type": "background", "kind": "solid", "layer": "front", "className": "rr-tint", "start": 0, "end": 30, "in": "none", "decor": True})
E.append({"type": "shape", "kind": "bubbles", "layer": "front", "count": 7, "className": "gr-orbs", "x": W/2, "y": H/2, "w": W, "h": H,
          "speed": 0.2, "start": 0, "end": 30, "in": "none", "style": {"opacity": 0.3}, "decor": True})
E.append({"type": "shape", "kind": "ribbon", "layer": "front", "className": "gr-ribbon gr-ribbon-front", "x": W*0.5, "y": H*0.9,
          "w": W*1.5, "h": H*0.09, "thickness": 46, "color": "#E6D6FF", "color2": "#7B3DF0", "speed": 0.4, "start": 0, "end": 30,
          "in": "fade", "keys": {"r": [[0, -6]]}, "decor": True})
E.append({"type": "shape", "kind": "ribbon", "layer": "front", "className": "gr-thread", "x": W*0.5, "y": H*0.9, "w": W*1.5,
          "h": H*0.09, "thickness": 6, "color": "#FFFFFF", "color2": "#B98CFF", "speed": 0.4, "start": 0, "end": 30, "in": "fade",
          "keys": {"r": [[0, -6]]}, "decor": True})
# open loop: progress bar on top
E.append({"type": "progress", "position": "top", "start": 0, "end": 30, "in": "none"})
# hook (lands by 0.2 s, <= 7 words) + bold sans / italic-serif captions, one idea per beat
caps = [
    (0.10, 2.35, "This trip went <em>way</em> too hard", "rr-hook"),
    (2.45, 4.05, "Night one: <em>the gorge</em>", ""),
    (4.25, 7.75, "light at the <em>end</em>", ""),
    (7.85, 10.85, "day two, <em>slow</em> mornings", ""),
    (10.95, 12.95, "the crew, <em>unbothered</em>", ""),
    (13.05, 14.45, "snack run <em>secured</em>", ""),
    (14.55, 17.15, "Shiva watching <em>over</em> us", ""),
    (17.25, 19.65, "views hit <em>different</em>", ""),
    (19.75, 22.25, "Coco Beach <em>detour</em>", ""),
    (22.35, 24.35, "fit check: <em>passed</em>", ""),
    (24.45, 25.45, "zero <em>sleep</em>", ""),
    (25.6, 30.0, "same time <em>next year?</em>", "rr-hook"),
]
for s, e, txt, extra in caps:
    E.append({"type": "text", "html": True, "className": ("rr-cap " + extra).strip(), "text": txt, "x": W/2, "y": round(H*(0.53 if "Shiva" in txt else 0.70)),
              "w": round(W*0.74), "fit": True, "wrap": True, "start": s, "end": e,
              "in": {"name": "maskUp", "dur": 0.4}, "out": "fade", "outDur": 0.18})
# frosted glass cards (glass-ribbon note cards) as chapter tags, top-left, <= 1 at a time
for s, e, txt in [(2.45, 4.6, "01 · night"), (7.85, 10.2, "02 · day"), (25.6, 28.0, "03 · the boys")]:
    E.append({"type": "text", "html": True, "className": "gr-note", "text": f"{txt}<span class='gr-dots'>…</span>",
              "x": round(W*0.30), "y": round(H*0.19), "start": s, "end": e, "in": {"name": "springPop", "dur": 0.5},
              "out": "fade", "keys": {"r": [[0, -3]]}})
# CTA in the last 2 s, cream pill
E.append({"type": "text", "className": "gr-tpill", "text": "tag your trip crew", "x": W/2, "y": round(H*0.80),
          "start": 28.0, "end": 30.0, "in": "springPop"})
plan["elements"] = E
plan["softCuts"] = [{"at": round(j, 3), "dur": 0.34, "sigma": 20} for j in joins]
plan["sfx"] = [{"t": 0.05, "kind": "impact", "gain": 0.45}] + \
              [{"t": round(j - 0.12, 3), "kind": "whoosh-short", "gain": 0.22} for j in joins] + \
              [{"t": 25.55, "kind": "impact", "gain": 0.5}, {"t": 28.0, "kind": "pop", "gain": 0.3}]
plan["finish"] = {"grade": "none", "grain": 3, "vignette": True}
plan["color"] = {"look": "punchy", "intensity": 0.6}
plan["words"] = []
plan["outputFile"] = "final.mp4"
json.dump(plan, open(p, "w"), indent=1)
print("elements", len(E), "softCuts", len(plan["softCuts"]))
