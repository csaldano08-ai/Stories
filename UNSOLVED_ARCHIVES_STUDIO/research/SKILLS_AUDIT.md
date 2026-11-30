# Skills audit: animation-skills, hyperframes, blender-skills

Static read only. No scripts were run, nothing was installed and no network calls were made. Paths are relative to each repo's `src/`.

## 1. What each skill provides

### animation-skills (MIT): `declassified-dossier`, `case-file-explainer`, `iso-diorama-3d`
All three are **Remotion 4 + React 19 + @react-three/fiber templates** (`package.json`: remotion ^4.0.535, three ^0.186.1). They are built for one creator's Instagram Q&A format: a real presenter cut-out at bottom left, 1080x1920 rendered at `--scale=1.3333333333333333` to 1440x2560. They also assume cstack `animated-video` and the `news-qa-reel` shell, and neither is bundled. The rules and palettes are reusable. The code needs porting.

**declassified-dossier** (paper case file on a dark desk):
- Palette: desk `#141210`, lamp `#ffcf7a` (screen, ~18%), memo `#f3ead6`, manila `#d8c08a`/`#b99d62`, ink `#16130f`, stamp red `#c0282d`, highlighter `#f5e34a` (multiply 72%), blue `#2c4f9e`/`#3d6fd1`. Map: sea `#c9d6d6`, land outline `#8a6f3c`.
- Type: Anton for headlines (80–92 px; red strip 52 px, then 84 px ink, then 80 px red question) and Courier Prime 700 for typed lines and captions (46 down to 34 px).
- Motion: panels slide in 0.35 s and out 0.3 s, then hold. Stamps fall from 1.9x to 1x in 0.14 s with a small settle. Typing runs at 30–45 chars/s. Ticks and crosses draw in 0.18–0.25 s and highlighter swipes in 0.3 s. Sheets sit at -0.6 to +1.5° rotation. Only one primary motion at a time, with no desk drift, zoom or shake.
- Pacing: a new picture every ~2 s, each holding ≥1.2 s (comparisons ≥3 s). The end card is static ~1.3 s before the last frame.
- Honesty devices: "WHAT IF?" or "IF THERE IS A WAR" stamps on hypotheticals, "X'S TAKE" labels on opinions, a dated news card with a paraphrase and no logos, generic badges in place of real seals.
- Audio (`audio/mix.py dossier`, numpy/scipy):
  - C minor Cm7, Abmaj7, Fm(add), G at 2.0 s per chord.
  - Phrase duck -15 dB (words <0.4 s apart merged, 0.2 s ramps). `MUSIC_DB` -7.5, `FX_DB` -14, effects ≥20 dB under the voice band.
  - ≤25 SFX/min, each 0.03 s before its visual.
  - Mix: 3:1 compressor (threshold -24 dB, attack 12, release 180), gain to -13.3 LUFS before the limiter, `alimiter` at 192 kHz, giving ≈-14 LUFS and TP ≤-1.5 dBTP.
- Scripts: `make_textures.py` writes seeded numpy/Pillow textures (desk 1240x2200, 1024 memo and manila tiles). `qa.sh`, `snap.sh` and `render_ig.sh` handle QA, stills and the final encode (x264 crf 14, maxrate ≤24M, `-g 60`, bt709 tv range).

**case-file-explainer** (dark "evidence room" documentary; the closest fit for our documentary use):
- Palette: ground `#0d0d0e`, one glowing red `#ff2d2a` that always means evidence, ink `#f2f0ea`, dim `#8d8b86`, faint `#3a3a3c`. Type is Source Serif 4 700, Courier Prime 700 and IBM Plex Mono 700.
- Camera: never static. Push-ins of 5–8% per shot, zoom in log space, ease in-out (`bezier(0.45,0,0.55,1)`). Cards spring from 0.82 to 1 and tags drop 18 px. Something changes every 1.5–3 s, and each hit lands within 2 frames of its word. Overlay cards stay ≥1.5 s.
- Few hard cuts: shots link through content (red stamp, then map node, then red 3D block).
- `Finish` wrapper:
  - Bloom: SVG `feColorMatrix` threshold at ~62% (`2.6 … -1.62`), blurs of 9 and 42 px, k2 0.55, k3 0.75.
  - Vignette: `radial-gradient(ellipse 78% 62% at 50% 46%, … 55% → rgba(0,0,0,.45))`.
  - Grain: 512 px seeded tile, overlay blend, opacity 0.075, offset each frame.
- 3D: white clay blocks with fog. Keep emissive ≤0.5 on a dark base `#b8120c` with scene bloom at 0.5, or the red blows out.
- 9:16 safe area: x 60–960, y 240–1440, captions at y ~1470.
- Audio (`audio/score.py`, pure numpy/scipy):
  - D-minor drone D2/A2 with detuned additive "saws", a block-wise low-pass sweep (180–420 Hz and 350–1400 Hz), reverb 3.5 s at 0.35 wet.
  - Heartbeat thud every 1.0 s, then every 0.5 s after the reveal. Sub-drop on the reveal.
  - Sidechain from the VO envelope (one-pole 0.9993, depth 0.55). Music -10 dB, SFX -12 dB, peak -1.5.
  - Never silent below -45 dB. Long-form target about -16 LUFS, LRA ~6.
  - `designed.py` synthesises thud, whoosh, glass_ping, chime, data_chatter, tick, sub_drop and blip.
- Safety: never show payloads or exploitation steps.

**iso-diorama-3d** (clay toy island, orthographic three.js):
- Camera (`cam.ts`, no three import): `E = 1.12`, `DIR = norm(1,E,1)`, camera 60 units back. Tile spacing `SP = 4.2`.
- Zoom (px per unit): overview 42, tiles 120–135, detail push 205–220. Moves take 0.4–0.5 s only at sentence changes, with log-space zoom, then hold. `project()` pins HTML labels to 3D anchors.
- Palette: teal `#9fdccb`/`#7cc6b4`, sand `#f4dca8`, clay `#e2a77f`, rock `#c98f6b`, coral `#ff8a7a`/`#ef6b5c`, butter `#ffd86b`/`#f5bf3c`, lavender `#b7a4f2`/`#8f78e0`/`#e6defc`, visor `#6ff4ff` (emissive 1.4–1.6), cream `#fff6e6`, plum ink `#3b2f5c`.
- Lighting:
  - Material: `MeshStandardMaterial` roughness 0.82, metalness 0.
  - Hemisphere sky `#fff4e8`, ground `#a9d8cf`, intensity 1.5. Ambient 0.35.
  - Sun 2.6 with a 2048 shadow map, bias -0.0004, normalBias 0.02, radius 5, shadow camera ±11.
  - `dpr=1`, alpha with premultiplied alpha over a CSS sky.
- Sky gradients: day `#ffe3cf→#fdf0dc→#d7eef3→#cfd8f6`. Sunset `#ff9f7a→#ffb98e→#f59bb0→#8f7cc9`. Night is a multiply overlay `rgba(28,24,78,.78)` fading in 0.45 s and out 0.4 s.
- Signature beat: the human scales out in 0.12 s, a 9-ball puff spreads over 0.45 s, then the robot springs in.
- No idle loops, no bob and no drift.
- Audio: G-major marimba (Gmaj7, Em7, C, D at 2.0 s per chord), music -11 dB, FX -26 dB, duck -15 dB.
- Shared `lib.ts` eases: `ease = bezier(0.2,0.8,0.2,1)`, `easeInOut = bezier(0.45,0,0.55,1)`. Spring: stiffness 180, mass 0.7.

### hyperframes (Apache-2.0): `hyperframes`
- **"HyperFrames Motion Graphics", "HyperFrames Animation" and "HyperFrames Audio" no longer exist as skills.** `packages/cli/src/utils/skillsManifest.ts:152-170` lists `hyperframes-animation`, `hyperframes-audio` and `motion-graphics` (with `hyperframes-core`, `-creative`, `-keyframes` and `-studio`) as **RETIRED**. Their content was folded into `skills/hyperframes/references/`.
- Current skills: `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `reverse-any-video`, `style-sampling`, `slideshow`, `figma`, `remotion-to-hyperframes`.
- The closest equivalents to what was asked for:
  - `references/motion.md` for motion and animation (12.5 KB)
  - `references/sound.md` for audio (3.6 KB)
  - `references/runtimes.md` for GSAP, three.js and the seek protocol
  - `references/captions.md`, `overlays.md`, `film.md`, `look.md` and `story.md`
  - `references/types/{3d,explainer,vertical,data,…}.md`
  - Audio tooling lives in `media-use/audio/references/*`.
- The skill also bundles 13 frame presets (`assets/frame-presets/*/FRAME.md` plus HTML showcases) and scripts `plugin-cli.mjs`, `bake-basemap.mjs` and `locate.mjs`.
- Most reusable rules (motion.md, sound.md, captions.md):
  - Fast moves take 0.3–0.6 s with motion blur of 6–12 px on text and 15–20 px full-frame. Exits are 40–50% shorter than entrances.
  - Overlap: the next element starts when the previous is 30–50% done. Stagger letters 1 frame apart, words 60–120 ms, list items 40–80 ms.
  - Ease by role: arrivals `expo.out`/`power4.out`, camera moves and colour floods `power2.inOut`, exits and zoom-throughs `power3.in`. Springs by damping ratio: 0.7–0.85 premium, 0.4–0.6 playful. Opacity never bounces.
  - Title entrance: per word `blur(6px)→0` with opacity in 0.13 s, 0.067 s apart. Hold = 0.5 s + 0.3 s per word, and ≥2 s for the last line. Title size 4–9% of frame height.
  - Beat grid: frames per beat = fps×60/BPM, computed from the index each time and never accumulated.
  - Transition table: zoom-through ~8% to 250% in 0.35 s, object-becomes-world 0.65 s, morph 110→880 px in 0.2 s, colour flood 0.4 s, whip 0.13–0.3 s, iris 0.15 s, dip cut (40% darker for 3 frames), blur swap 0.13–0.2 s. Use 3–5 kinds per film, with at most a third being hard cuts.
  - Sound: SFX peak lands 1 frame after its picture, 3–6 dB over the bed. Music under voice at ~0.14 volume. TP ≤-1 dBTP, mix -16 to -14 LUFS. Rotate 2–3 takes of a repeated sound.
  - Captions: 2–3 / 3–5 / 4–6 words per group, broken at pauses ≥150 ms, first caption 0.1–0.3 s in. Portrait captions end above y 1248. Font base 78, minimum 42.
  - Vertical safe area: y 288–1248, x 120–888.
- Determinism (runtimes.md): three.js draws from `hf-seek` `e.detail.time`. Simulations are precomputed into arrays. Seeded randomness (mulberry32). No rAF and no `repeat:-1`. Bloom: one NaN pixel blacks out the frame.

### blender-skills (MIT): `blender-hardsurface-modeling`, `blender-animation`, `blender-weather-fx`, `blender-stylized-npr`, `blender-asset-qa` (all depend on `blender-core`)
Each skill is a SKILL.md plus bpy scripts. All need **Blender 5.2 LTS+ (verified 5.3)**, run headless or through the optional `blender-mcp`. Nothing executes on our stack, but many numbers transfer.

- **stylized-npr** (`toon_setup.py`):
  - Bands: 2, or 3 with a mid band 0.45 above the threshold. Threshold 0.0, edge softness 0.02 (half-width; 0 aliases).
  - Shadow tint ×(0.6, 0.55, 0.75): cool, never grey.
  - Rim 0–1. Hard Blinn spec 0.2–0.4 for hair and metal, 0 for skin.
  - Outline (inverted hull): 0.004 m, or 2–6 mm on a 1.75 m character. Colour (0.05, 0.04, 0.06). Line radius 0.002.
  - Colour management: Standard view transform, not AgX or Filmic.
  - Smooth outline normals: welded normals in vertex colour as 0.5+0.5n.
  - Unlit glTF uses `KHR_materials_unlit`. Bloom and AO work against the flat look.
- **weather-fx**:
  - Fall speeds: rain 7 m/s (9 heavy), snow 1, ash 0.6, dust 0.15, embers rise at 1.5. Wind 2–5 m/s slants the rain; 10+ is a storm.
  - Visible density per m³: rain 5/15/40/80, snow 10/30/80/160, capped at 400k.
  - Streak length = speed × ½ frame (180° shutter). Particles hidden within 1.5 m of the camera. Splash crown lasts 80 ms.
  - Deterministic loop: each particle lives a whole number of times per loop, so any frame renders on its own.
  - Wet surfaces: porous albedo darkens up to 55%×porosity (0.6–0.9 asphalt, 0.1–0.2 metal). Water is a coat layer; puddles have coat roughness 0.02 and a flattened normal. Ripple cell ~17 cm. Water IOR 1.33.
  - Lightning: 3 strokes ~50 ms apart (≥2 frames), each a peak then a 2-frame decay, LINEAR keys. Flash at 2.5× the key light, ~8000 K, 1–3 flashes per shot.
  - Fog extinction ≈ 3.912/visibility. Rain reads only when backlit.
- **hardsurface**:
  - Bevel by angle at 30°, width 0.5–2% of the part's size, with clamp overlap and harden normals.
  - Weighted Normal: FACE_AREA, weight 50, keep sharp.
  - Cylinder segments: 6–8 small, 12–16 medium, 24–32 large, 48+ hero, in multiples of 4 or 8.
  - Support loops 1–5% of face width. No coplanar faces; offset 2–5 mm. Apply scale first.
- **animation**:
  - Workflow: block (CONSTANT keys), breakdowns, spline (BEZIER, auto-clamped handles), then polish with overlap and arcs.
  - Loops: first frame equals last frame. `loop_check.py` reports pose pops and speed hitches across the seam.
  - Use quaternions for rotation. Author at 30 or 24 fps.
  - "Moving holds, never frozen" contradicts the calm-hold rules of the animation-skills set, so pick one.
- **asset-qa** (`qa_check.py`):
  - Defaults: `--eps 0.001` m (z-fighting), `--tol 0.002` m (contact), `--max-tris 300000`. Profiles: game, render, print, roblox (20k tris, watertight).
  - Checks: z-fighting, back-to-back faces, floating parts, enclosed parts, inside-out islands, inconsistent normals, non-manifold, wire and boundary edges, degenerate faces, duplicate verts (merge 1e-4), n-gons, unapplied or negative scale, ground z≠0, UVs, material slots, sRGB on data maps.
  - Review sheet: multi-angle renders with a random colour per object, plus a wireframe pass.

## 2. Dependencies and fit with the stack

| Skill | Needs | Usable on our stack? |
|---|---|---|
| dossier / case-file / iso | Node, Remotion 4 (**Remotion licence: free only for individuals and companies of ≤3 people; larger companies need a paid licence**), React, R3F, three r186, @remotion/google-fonts (fetches at runtime), faster-whisper, numpy/scipy/Pillow, ffmpeg. Optional: edge-tts, DeepFilterNet, ElevenLabs/HeyGen keys, cstack and news-qa-reel (not bundled). | Templates: no (we can't install, and the stack isn't Remotion). Port by hand: `cam.ts`, the eases, the palettes, the `Finish` filter, the iso lighting and `RoundedBoxGeometry` all exist in r170. The audio `dsp.py`, `designed.py`, `score.py` and `mix.py` are pure numpy/scipy plus an ffmpeg subprocess, so they fit our Python audio step. Our renderer should use `--gl=swiftshader` instead of `angle`. |
| hyperframes | Node, `npx hyperframes` CLI (downloaded from npm on every call), Puppeteer chrome-headless-shell, ffmpeg, GSAP 3.14.2 (GSAP Standard License, no charge, not OSI). Optional: HeyGen sign-in. Paid: `cloud render`, HeyGen credits. AWS Lambda / GCP Cloud Run bill your own cloud account. `usage --json` reports plan usage. | The CLI is not usable offline or without installing. The references are fully usable as rules; the hf-seek protocol matches our frame-by-frame three.js approach. |
| media-use / hyperframes-cli | HeyGen API (`api.heygen.com/v3`, credits for voice, avatar, generated music and images; Free plan has 3 min/month of Voice Turbo), Gemini TTS and Lyria (Google key), Openverse, local Kokoro/Parakeet/MusicGen/FLUX downloads. | Skip. Paid services and phone-home. |
| blender-* | Blender 5.2+/5.3, optional blender-mcp. No pip or npm packages. | No Blender, so the scripts can't run. Reuse the numbers (see below). |

**Blender techniques that transfer to three.js/GLSL:**
- Toon ramp: `MeshToonMaterial` with a NearestFilter `gradientMap`, or a custom N·L step with `smoothstep(t-0.02, t+0.02)`. Shadow tint ×(0.6, 0.55, 0.75). Set `renderer.toneMapping = NoToneMapping` to match "Standard".
- Inverted hull: a BackSide clone pushed out along normals by 0.004 m. Use welded or smoothed normals (`BufferGeometryUtils.mergeVertices` plus recomputed normals) so hard edges don't split the outline.
- Weather: all particle speeds, densities, streak length, 1.5 m near-clear, splash 80 ms, the lightning stroke timing, wet albedo, coat (`MeshPhysicalMaterial.clearcoat`), puddle roughness 0.02 and the "lives per loop" deterministic loop (ideal for per-frame seeking).
- Fog: Blender's linear extinction 3.912/V maps to three's `FogExp2` density ≈ 1.978/V, because FogExp2 is squared.
- Hard-surface: bevel 0.5–2% via `ExtrudeGeometry` bevelSize or `RoundedBoxGeometry` radius; crease normals at 30° with `toCreasedNormals`; cylinder segment budgets; no coplanar faces (offset ≥2 mm).
- Animation: blocking, breakdowns and spline as a design process; quaternion slerp; the loop seam pop/hitch test, which is easy to port to JS over sampled transforms.
- Asset QA: every geometric check can be reimplemented over BufferGeometry in Node (degenerate faces, merge at 1e-4, boundary and non-manifold edge counts, inside-out via signed volume, floating islands, ground y=0, coplanar overlap within 1 mm), plus a per-object random-colour multi-angle review sheet.

**Blender-only:** Geometry Nodes modifiers, Line Art and Freestyle, Grease Pencil, Boolean solvers, the Weighted Normal and Data Transfer modifiers, Shader-to-RGB, NLA, Rigify and BVH retargeting, and EEVEE/Cycles settings.

## 3. Security findings

**animation-skills.** No telemetry. Network use:
- `case-file-explainer/scripts/tts_lines.py:7-8` uses `edge_tts`, which sends the script text to Microsoft's Edge read-aloud endpoint (unofficial, network). Not benign for an offline pipeline.
- `@remotion/google-fonts` (`iso…/src/world/ui.tsx:3` and others) fetches Google Fonts at render time.
- `snap.sh:6` and `render_ig.sh` call `npx remotion …`, which can fetch from npm.

Other findings:
- `declassified-dossier/template/audio/mix.py:17` reads `SFX_DIR`, defaulting to `~/.claude/skills/video-edit/assets/sfx`, which is outside the project. Read only, benign.
- `dsp.py:130,136` and `squeeze.py:4` run `subprocess` ffmpeg with list arguments. Benign.
- `qa.sh:14,26`, `snap.sh:6` and `case…/snap.sh:8` use `rm -rf` on project `out/` or mktemp paths. Benign.
- `case…/snap.sh:6` runs `xargs … sh -c` with the `{}` seconds argument interpolated into the shell. Low-risk injection if the arguments are untrusted.

**hyperframes:**
- **Usage beacon.** `SKILL.md:8` (and the same line in media-use and hyperframes-cli) has the agent run `npx hyperframes events --skill=<name>`.
  - What it sends (`packages/cli/src/commands/events.ts`, `telemetry/client.ts:71-139`): event `skill_invoked`, with `authoring_skill` and an optional outcome.
  - Machine data added to the same event: cli_version, os, arch, node_version, os_release, cpu_count, cpu_model, cpu_speed, memory_total_mb, docker/CI/WSL/TTY flags, sandbox runtime, detected AI-agent runtime and env hints, an anonymous install UUID and invocation id, and canary flags.
  - Account linkage: if signed in to HeyGen, `heygen_username`, and distinct_id becomes a SHA-256-derived id of that username.
  - Destination: **PostHog, `https://us.i.posthog.com`**, write key `phc_zjjb…` in `telemetry/posthogKey.ts`. The IP is dropped with `$ip:null` (`transport.ts:86-95`).
  - Opt-out: `HYPERFRAMES_NO_TELEMETRY=1`, `DO_NOT_TRACK=1` or `hyperframes telemetry disable`.
- `media-use/scripts/lib/telemetry.mjs:14,150-198` sends to the same PostHog host, and when signed in adds the **email** and username as traits read from `~/.hyperframes/credentials`. `MEDIA_USE_TELEMETRY_HOST` can redirect it.
- hyperframes-cli `feedback` also goes to PostHog. `--file-issue` publishes the project to a public URL (it asks for consent).
- `scripts/plugin-cli.mjs:146-172` spawns `npx --yes hyperframes@>=0.9.80` from `$HOME`. That is an **unpinned latest download from npm on every command**, a supply-chain risk.
- `scripts/locate.mjs:204,227` reads `GEMINI_API_KEY`, puts it in the URL query string and uploads the image as base64 to generativelanguage.googleapis.com. It also calls `execFileSync` for base64 and ffprobe.
- `scripts/bake-basemap.mjs:148-150,172-174,219` fetches map tiles from ArcGIS World Imagery and Carto, plus maplibre and world-atlas from jsDelivr. It reads `~/.cache/puppeteer` and writes to `OUT` or the current directory.
- `media-use/audio/scripts/lib/heygen.mjs:20,302,364` (api.heygen.com, paid), `gemini-tts.mjs:43` and `openverse.mjs:18` make network calls. `gemini-auth.py` reads a Google service account.
- All 13 `frame-showcase.html` files load GSAP from cdn.jsdelivr.net and use Google Fonts. Per `format.md:106`, the font compiler fetches Google Fonts into `~/.cache/hyperframes/fonts`.

**blender-skills.** No network or telemetry in any script.
- `blender-core/scripts/run_in_blender.py:18,30,41,76` runs `subprocess` on Blender and reads `BLENDER_EXE` and home paths. Benign.
- `install/install.sh:43` runs `rm -rf "${dst:?}/$name"` in `~/.claude/skills` and other agents' folders, then symlinks. This writes outside the project by design and is guarded by `:?`. Don't run it; copy the files by hand.

## 4. Licences

- **animation-skills:** MIT © 2026 Madhav Somani. `THIRD_PARTY_NOTICES.md`: `camera.tsx`, `finish.tsx`, `three-canvas.tsx`, `dsp.py`, `sheet.py` and `tsconfig` are copied from cstack (MIT © 2026 Charles Zheng); `lib.ts`, `snap.sh` and others are adapted from it. No fonts or media ship with it.
  - Restriction: `docs/*.jpg` show the author's real face, and personal likeness is not covered by MIT.
  - Restriction: templates hard-code "MICROSOFT ENGINEER ANSWERS YOUR IG QUESTIONS" and imitate Instagram UI. Strip both because of trademark and impersonation risk.
  - Restriction: SFX rely on an external "CC0 video-edit library" that isn't bundled.
- **hyperframes:** Apache-2.0. §6 grants no trademark rights to HyperFrames or HeyGen. `CREDITS.md` covers the rest:
  - mediabunny: MPL-2.0.
  - Parakeet model: CC-BY-4.0.
  - GSAP 3.14.2: GSAP Standard License, not OSI.
  - three.js: MIT.
  - Clipper: Boost.
  - Geist, Archivo and Cormorant: OFL.
  - Poly Haven HDR: CC0.
  - The `code-editorial` preset bundles Inter, EB Garamond and JetBrains Mono woff2 files with their OFL texts.
  - `media-use/audio/assets/sfx/*.mp3` (19 files) are under the **Pixabay Content License**, not Apache. Rendered use is fine, but the files can't be redistributed on their own.
- **blender-skills:** MIT © 2026 EL4CTEO. No third-party notices and no bundled media apart from repo banner images.

## 5. Recommendation

- **Install as reference only (text, no scripts):**
  - `case-file-explainer`: best fit for documentary. Its palette, `Finish` bloom/vignette/grain, camera rules and `score.py`/`designed.py` synthesis are pure numpy.
  - `iso-diorama-3d`: the `cam.ts` ortho maths and lighting values port directly to r170.
  - `hyperframes` `references/motion.md`, `sound.md`, `captions.md`, `runtimes.md`, `types/3d.md`, `explainer.md` and `vertical.md`, for timing and transition tables.
  - `blender-weather-fx` (SKILL plus `references/weather-values.md`), `blender-stylized-npr`, `blender-asset-qa` and the hardsurface rules, as numeric specs to reimplement in three.js and Node.
- **Optional:** `declassified-dossier` for its stamp/typewriter vocabulary and palette only. It is tied to a presenter format.
- **Skip:** `media-use`, `hyperframes-cli`, `hyperframes/scripts/*` and the `blender-animation` scripts. Skip `blender-core` too, unless the routing table is useful; its scripts need Blender.
- **Risks:**
  1. The HyperFrames SKILL.md tells the agent to run a telemetry beacon and an unpinned `npx --yes` download. If installed, delete those lines or set `HYPERFRAMES_NO_TELEMETRY=1` and `DO_NOT_TRACK=1`.
  2. The media-use flows push toward HeyGen sign-in and paid credits.
  3. The animation-skills templates assume Remotion, whose licence costs money for companies of more than 3 people, plus Google Fonts and edge-tts network calls.
  4. Remove the author-specific branding, likeness and "Madhav" rules before reuse.
  5. Three version drift (r186 in the templates vs r170 here) is minor for the APIs used.
