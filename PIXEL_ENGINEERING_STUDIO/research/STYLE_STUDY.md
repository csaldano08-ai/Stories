# STYLE STUDY: sources for "PIXEL ENGINEERING HD"

Target: vertical 1080×1920, 60 fps, three.js steam-locomotive cutaway. Real 3D low-poly + cel shading + low internal resolution with nearest upscale, pixel snapping and a palette, clipping-plane sections with caps, colour-coded energy flows, particles, motion-graphics labels.

Sources: `/root/lemo-opuscar/styles/<slug>/{STYLE,DEMO}.md` (read only, never modified). Demo code is in the sparse clone `$R = /tmp/claude-0/-home-user-Stories/a8b49ba3-0b42-5f63-ab9e-6d46f6dcf045/scratchpad/style_study/repo/styles/<slug>/demo/`. I added `precise-mechanism hd-2d hardcore-info teardown blueprint iso-infographic assembly-line-diagram one-bit-dither` to that clone. Library fps support: `core/render/video.mjs --fps 60 --size 1080x1920` (both even, OK). hd-2d already renders at 60 fps.

Slug map:

| Name asked | Slug |
|---|---|
| Color-Coded Mechanism (MAIN) | `precise-mechanism` |
| 2.5D Pixel Art | `hd-2d` |
| Line-Art Cutaway | `hardcore-info` |
| Low-poly Isometric Island | `lowpoly-island` |
| Exploded Teardown | `teardown` |
| Blueprint | `blueprint` |
| Swiss Motion Graphics | `swiss-motion` |
| Isometric Infographic | `iso-infographic` |
| Assembly-Line Diagram | `assembly-line-diagram` |
| (extra reference for the pixel pipeline) 1-bit Dither | `one-bit-dither` |

None of the nine styles is marked ✦. No image generator is needed: every demo is drawn in code, and the CREDITS files say so.

---

## 1. Color-Coded Mechanism (`precise-mechanism`): MAIN

- **Renderer** (`demo/film.js`): `WebGLRenderer({antialias:false, preserveDrawingBuffer:true})`, `setPixelRatio(2)` (2× supersampling), `localClippingEnabled=true`, `ColorManagement.enabled=false`, no tone mapping. Camera: `PerspectiveCamera(20°)`, a long lens that reads close to orthographic. Framing is shifted with `camera.setViewOffset(W,H,ox,oy)` so text gets a clear third.
- **Material**: one custom `ShaderMaterial` (`VS`/`FS` at film.js:47–100), DoubleSide.
  - `cel()` gives 2–3 tones: lit = flat colour; shade = colour × (.80,.80,.86); a deep tone for faces turned away; a tiny highlight. No env map, no specular, no cast shadows. Light direction `LIGHT(-.55,1,.45)` is fixed in world space and transformed to view space every frame.
- **Outline** (`demo/film-outline.js`, `makeOutline`):
  - Pass 1 is colour into an RT with `samples:4`. Pass 2 is view normals + `DepthTexture(FloatType)`: each part swaps to its own `MeshNormalMaterial` with the same clipping planes, so cuts also clip in the edge pass.
  - Composite: an edge is drawn where the depth Laplacian is > 0 (near side of a step only, so no double lines) or at a normal crease. Line colour = `mix(col*.52, ink, .28)`, i.e. the part's own colour, darker, never black. Radii `rD 2.6`, `rN 1.6`, `kD .0022`.
- **Section cuts**: `cutSet()` plus `setWedge(cs, axis, centre, open)` make two `THREE.Plane`s with `clipIntersection:true`, removing a wedge around an axis.
  - Caps are not done with a stencil. The back faces seen through the cut (`!gl_FrontFacing`) are shaded as the cut face.
  - The shader intersects the view ray with the cut planes and hatches at 45° in world units on that plane (`u = length(hp.xz-hatchU.xz)+hp.y; fract(u/.21)`), so the hatching never swims.
  - Rule: cut only the housing, never the part it reveals.
- **Dye (flow colour)**: per-group uniforms `colA` (neutral) → `colB` (system hue). A spherical front of radius `R` grows from an origin `O` (a mesh point, arbor or impulse pin), with a pale "wet edge" rim. `DYE` order follows the energy flow. Never a global crossfade.
- **Explode**: `lift(k,t)`. Layers rise with `ss` (smoothstep), stagger `LIFT_ORDER`, bridges first. They land with `ei` (cubic in) in reverse order, and the last landing is the lock.
- **Palette**: ground `#F3F0EA`, neutral `#DDD8CF`, ink `#25282D`, grey `#7A756D`, energy `#E6B94F`, transmission `#79B09F`, control `#8A97D4`, accent `#E8472A` (one only), dial `#FAF8F3`, floor `#E7E2D9`.
- **Motion**:
  - One master clock: a `SPEED` curve (real → ¼ → 1/40) whose integral drives every part. Ratios are exact, slow motion is stated on screen, and speed changes never jump.
  - Camera keys `CAMS`/`camAt` (el, az, dist, target, view offset) use Hermite interpolation. Four continuous moves, joined only by a hard cut or a match cut. Rendered at 24 fps on ones.
- **Labels** (`demo/film-overlay.js`): an HTML/SVG layer re-projected every frame (`scr()`).
  - Three levels only. Primary: headline 60–64 px, or part name ~30 px in ink plus an 18 px line. Secondary: ≥22 px, mid grey. Tertiary: `FIG. n · …` 13 px mono.
  - A label grows out of its part: leader → colour dot in the system hue → text slides in. It pins to clear space when it would cover a part.
  - Fonts: Inter 600–650, IBM Plex Mono caps, Noto Sans SC. Subtitles bottom-left, ZH 34 px over EN 22 px. The end card is a title block.
- **DON'T**: rainbow parts (colour by system, not by part); two accents; reflections, specular or transparency; bevels (they double the outline); tooth pitch < 12 px at 1080p; spinning fine teeth faster than 45°/frame; hatching in screen space; a housing moving through the parts; dissolves or slides; film grain.

## 2. 2.5D Pixel Art (`hd-2d`)

- **Important finding**: this demo does not use a low internal resolution with nearest upscale.
  - It renders at full HD, supersampled (`makePost(..., {ssaa:2})`, 3840×2160 internal, MSAA). All the pixel feel comes from pixel textures and pixel sprites drawn on small canvases.
  - Stability comes from constant texel density and `NearestFilter`, not from camera snapping. The low-res-RT technique comes from `one-bit-dither` and `pixel-rpg` (§10).
- **Renderer** (`demo/main.js`): `antialias:false`, `setPixelRatio(1)`, `ACESFilmicToneMapping` exposure 1.15, `PCFSoftShadowMap`, `PerspectiveCamera(32°)`, 60 fps.
- **Pixel tools** (`demo/px.js`):
  - `PX` canvas class with `set/rect/poly/line/ellipse/fill`.
  - `outline(k=.32, tint)` adds a 1 px "selout": transparent pixels next to the sprite take the neighbour colour, darkened toward ink `#160e1e`.
  - `ramp(cols, dz)` picks from 3–6 swatches by brightness with a 4×4 Bayer dither (`bayer(x,y)`). The dither band must stay narrow: `dz` ≈ .22 on sprites, ≈ .45 on textures, or you get checkerboard everywhere.
  - `texOf()`: `magFilter=NearestFilter`.
  - `kit.js` `worldUV(geo, tile)` keeps one density on every surface: **24 px/m** (`PPM`). Sprites are 34×50 px at 1/30 m per pixel.
- **Sprites**: lit billboards (Lambert, alphaTest .5) that cast cut-out shadows (custom depth/distance materials).
  - A front fill light ~2 m before the hero is mandatory.
  - A point light must sit 0.45 m toward the camera from its lantern. Sprite lighting is capped: `min(outgoingLight, diffuse*1.35+emissive)`.
  - Every source gets an additive `glow` sprite so bloom has something to grab.
- **Post** (`demo/post_ts.js` `makePost`): physical DOF (CoC = `aper*(1/focus-1/z)`, 96-tap spiral, far cannot bleed over near), with tilt-shift folded into the same signed CoC (never a separate blur pass) → UnrealBloom (.55/.75/.85) → vignette/grade (amt .62, warm .1, contrast .2) → ACES. No grain.
- **Motion rule**: "sprites step, everything else glides".
  - Walk cycles are 4 frames at 6–10 fps (`['w0'..'w3'][floor(t*9)%4]`); idles alternate 2 frames at ~1.4 Hz; poses are data tables.
  - Camera, lights, particles and focus update every 60 fps frame.
  - `flick(t,seed)` gives ±20 % flame flicker; one `lit` value drives the sprite, the light (∝ lit^1.3) and the glow together.
  - Camera paths are `track()` monotone cubics of 2–7 keys, no overshoot, always looking down.
- **Palette (night demo)**: sky `#050818→#101d3e→#2c4262`, fog `#16223a`, fire `#ff9d4a #ffae55`, lantern `#ffb050`, cool fill `#9fb2e8`, ink `#1a1016` (never pure black). UI gold `#d8c28e` on a navy plate.
- **Type**: Cinzel (titles) and Cormorant Garamond italic (subtitles, ~50 px centred low on a dark band). The dialogue box types its text over 92 % of the voice.
- **Particles**: `fx.js` `particles(n, fn(i,t,o))` is deterministic CPU (good for frame-by-frame rendering). Also `rain`, and `beamCard` (camera-facing strips; a cylinder beam facing the lens gives NaN, and bloom spreads it into black blocks).
- **DON'T**:
  - Wide dither bands.
  - A light sitting on a billboard plane.
  - Tilt-shift as a separate pass.
  - Eye-level camera; wipes; 3D spins.
  - Using "HD-2D" as a title or brand: it is a Square Enix trademark (see the licence section).

## 3. Line-Art Cutaway (`hardcore-info`)

- **Renderer** (`demo/main.js`): `antialias:false`, `alpha:true`, `PX=1920`, `SS=2`, `PerspectiveCamera(18°)` (long lens).
  - Two passes per jitter into float RTs. `uMode=1` writes view normal + linear depth (FloatType, Nearest); `uMode=0` writes grey value.
  - Then an edge shader (`edgeMat`) and a weighted downsample (`downMat`) accumulate into a HalfFloat RT.
- **Line hierarchy**: silhouette ~2.7 px ink `#141414` (distance to the other class); occlusion ~1.7 px (Laplacian of 1/z); creases and small parts ~1 px graphite. Widths are in screen px and never scale with the camera. A lighter 4th tier is for hands and tools (alpha .5 flag).
- **Anti-flicker**: `renderView(key, rect, setup, opt)` accumulates `JIT=8` rotated-grid sub-pixel jitters (`JOFF`) inside a 0.12-frame shutter (`SHUTTER=.12/24`). That is AA without motion smear; a long shutter gives ghost lines. Render targets are cached by size (`targets(key-WxH)`) so a growing magnifier inset stays sharp.
- **Sections**: `renderer.clippingPlanes = opt.clip` (a global clip plane, `clipPlane`, `magPlane`).
  - Back faces (`!gl_FrontFacing`) are shaded as the cut face, with screen-space 45° hatch: `hatch(period)=mod(gl_FragCoord.x+gl_FragCoord.y, 10)`.
  - A different material gets a lighter hatch (plastic `uKind 4`), so a cross-section reads metal | plastic | metal. A lit path stays solid on the cut.
  - Hatching is done in screen space here, the opposite of `precise-mechanism`: OK for this film's mostly locked framing, but it swims on moves.
- **Flow** ("the one-colour path"):
  - Each path mesh carries a path parameter attribute `vS` (written by `setS`). Uniform `uPath` (0→.78) lights the route with a lighter head (`smoothstep(.035,0,pe-vS)`). `uUmax` floods the end part outward from its feed point; a drain reverses it.
  - `uTrace` runs a light once around a ring (`withR` / `vR`).
  - One accent only: `#FF4D1A`.
- **Palette**: paper `#F6F5F0` with a 40 px grid at 4 % ink and crosses every 200 px; ink `#141414`; graphite `#5A5955`; part greys `#FBFBF9 #EDEDEA #DCDCD8 #BCBCB8 #4A4A49`.
- **Labels** (2D canvas projected from 3D anchors every frame): `tag()` (anchor dot → straight leader → name in IBM Plex Sans SemiBold uppercase, +1.4 px tracking → one mono spec line), `dimLine()` (grows from its middle, then arrowheads, then number), `arcs()`, `hatchFill()`, `titleBlock()`.
  - Text writes on and wipes off left to right, like a plotter: no fades.
  - Sizes: title 54–64 px, name 21 px, spec 15 px mono.
  - Subtitles bottom-left on a paper plate with an ink rule.
- **Motion**: 24 fps. Explode with a fast start, long settle and ~2.5 % overshoot, dashed assembly guides growing. Closing reverses it, bottom first, with clicks.
  - Long takes; cuts go through a shape (push into a gap, open a circle into the next shot or a magnifier).
- **DON'T**: uniform line width; no jitter accumulation (crawl) or a long shutter (ghosts); coplanar touching parts (they draw no line; recess them); 2D anchors on hidden parts; accent creep; label pile-up; fades or wipes from outside the medium.

## 4. Low-poly Isometric Island (`lowpoly-island`)

- **Renderer** (`demo/main.js`): `antialias:false`, `setPixelRatio(1)` with `SSAA=2`, `NeutralToneMapping` exposure 1.0, `OrthographicCamera`.
  - Frustum height is the zoom (5–7 close, 12–16 whole world, up to 420 for a scale reveal). Camera distance must be ≥ 3× frustum height.
  - Azimuth 45°, elevation 30° (build), 33–35° (day), 20–25° (night), 50° (map). The projection never changes.
- **Materials**: `MeshStandardMaterial({flatShading:true, roughness≈.9})`, no textures; each tile's lightness jittered a few %. Hex columns `CylinderGeometry(r,r,h,6)`, axial `hex2w(q,r)=[√3(q+r/2), 1.5r]`. The side column top sinks below the cap (avoids z-fighting).
- **Post** (`demo/post.js` `makePost`): RT `samples:4` + `DepthTexture` → `GTAOPass` (mandatory: it draws the seams) → depth-to-screen sky gradient haze plus stars → light tilt-shift at the edges → bloom → pastel grade → tone map. No outlines, no black.
  - Pitfall: use `orthographicDepthToViewZ`, not `perspectiveDepthToViewZ`, in shared post code. GTAO renders sprites as quads, so hide them for the AO pass.
- **Palette**: sand `#f3dfab`/`#e2c68e`, grass `#93c96c #7fbd62`, earth `#c99c6e`, rock `#b4b8bd #8f949c`, walls `#fbf3e6 #f5c2b0 #b5dccb #a9cbe8`, roofs `#d9644a #4f7fb8 #e0874f`, warm window `#ffc676`. Time-of-day keyframes (zenith/horizon/sea/sun) are interpolated. Night: only the warm emissives stay bright.
- **Arrival curves** (`demo/world.js`):
  - Rise = cubic up, then `sin(s*13)*exp(-s*7)*.18` (damped sine) with a splash.
  - Pop = `1-exp(-9s)*cos(17s)` (~25 % overshoot).
  - Drop = fast ease-in, damped bounce, volume-preserving squash `sy = 1-.16*exp(-12s)*cos(26s)`.
  - Growth is scheduled on the music grid, at most one piece per slot, and every event carries a note.
- **Beams**: camera-facing Gaussian ribbon plus a halo copy (not a double-sided cone).
- **Type**: Quicksand 600 subtitles (44 px, warm white, navy shadow, a hex icon tinted by time of day); Josefin Sans caps titles that rise like tiles.
- **DON'T**: perspective or fov change; outlines or black; textures; dissolves or whip-pans; camera too close for its frustum; two events in one grid slot; grain.

## 5. Exploded Teardown (`teardown`)

- **Renderer** (`demo/src/main.js`): `ACESFilmicToneMapping` .9.
  - Uses the library's `core/three/post.js` `makePost(..., {ssaa:2, ao:true, aoRadius:4, aoThickness:4})`: MSAA → GTAO → physical DOF → high-threshold bloom → vignette.
  - `MeshPhysicalMaterial` (plastics roughness .55–.7, clearcoat boards).
  - Lighting: HDRI `photo_studio_loft_hall_2k.hdr` via PMREM, warm key, cool rim that follows the camera, `ShadowMaterial` floor (opacity .38). Dark graphite sweep background `#34363a→#0d0e10`.
- **Explode** (main.js:162–172):
  - `pop(x)=1-(1-ss(x))^3` going up, `eio` (ease-in-out) going down. Per-layer offsets `OFF[k]`, start times `UP/DOWN`. Layers leave top first, 0.15–0.2 s apart; closing is bottom first at ~1 s per layer.
  - Repeated parts lift in a wave ordered by distance from a corner (`rank`).
  - `gapE` opens an extra gap for the camera to dive into.
  - While held apart, layers float with offset phases (`fl()`), but are frozen during macro stops.
- **Camera**: keys in product coordinates, monotone cubic (`track` from `core/lib.js`), no Catmull-Rom overshoot. Labels sit in a column on the free side, made room for by a view offset, not by moving the object.
- **Labels** (`demo/src/overlay.js`): `label(t,o)` = anchor dot + leader (diagonal then horizontal) + two-digit index in the accent `#ff6b3d` + name (Noto Sans SC 500, 28–32 px) + one mono spec (JetBrains Mono 15–22 px).
  - `dimension(t,o)` draws dimension lines in scene perspective, with text on a small dark plate along the line angle.
  - Ink `#f1efe9` at full / 60 % strength.
- **DON'T**: invented numbers (keep FACTS.md); overshooting splines; labels shorter than their reading time; over-bright sweeps; brand marks on parts; crushed blacks; cuts to black, slides, split screens.

## 6. Blueprint (`blueprint`)

- **Rendering**: this is 2D, not 3D ("3D rendering never").
  - `demo/paper.js` is a WebGL2 compositor: procedural cyanotype in sheet coordinates, ink bleed, wet stains, shadow channels.
  - `demo/draw.js` is the drafting engine: `line()`, `solid()` (paper fill before stroke = painter occlusion), `hatch()`, `gearPts()`, `dim()`, `balloon()`, `arrow()`, `text()`, plus `fxShadow/fxWet`.
- **Line weights**: four (3.2/2.0/1.25/0.9 sheet units). On screen, width = sheet width × zoom^0.65, so close-ups don't turn to sausages and wides don't vanish. Dash conventions (centre, hidden, phantom) scale with zoom.
- **Palette**: blue `#18336B→#2A58A6`, line `#E7F0F9`, table `#0D1116`. One non-blue colour, used once: a rubber stamp (red), and it carries the verdict.
- **Motion**:
  - Draw-on by arc length (`trunc`) with a glowing nib, in drafting order: centre lines → outlines → detail → hatching → dimensions → balloons → labels. Each layer starts on a beat.
  - Gears advance one tooth per subdivision with a short ease-out (escapement-like).
  - Failure = slowing or sagging over 1.5 s; joy = a back-ease overshoot. Hard cuts on downbeats.
- **Type**: Architects Daughter (hand), B612 / B612 Mono (title block), Allura (signature). Subtitles are "NOTE / n" boxes placed in empty sky, never at the bottom.
- **Useful for us**: `dim()`, `balloon()`, and FIG-number transitions ("FIG. 1" struck through, "FIG. 2 · EXPLODED VIEW"); a title block as the end card.
- **DON'T**: 3D shading; hologram glow; subtitles on the ink buffer; line weights not scaled with zoom; the figure near the sheet edge; explosions upward into the header.

## 7. Swiss Motion Graphics (`swiss-motion`)

- **Rendering**: pure 2D Canvas with a 2D camera matrix.
  - Grid: 1920×1080, 12 columns, ~96 px side margins, 24 px gutters, 24 px baseline. The frame can be a spread: programme on the left, artifact on the right.
  - Flat rects; merged bars overdrawn 1 px at seams. No gradients, shadows, particles or grain.
- **Palette**: page `#EAE9E5`, paper `#FFFFFF`, ink `#111111`, one signal colour (`#E30613`, or `#FF5A00`, or `#1F3FFF`). The signal is the only thing allowed to be inexact.
- **Easing** (`demo/ease.js`): two curves only.
  - `E = cubicBezier(.7,0,.2,1)` for every snap. `snap(t, t1, d=E8)` lands exactly on the beat, starting one note value earlier.
  - `lin` (linear) for drawn lines, playheads and the exception.
  - `steps(t,a,b,n)` makes stepped climbs ("one module at a time"); `track(keys)` builds multi-key snaps.
  - BPM 120 (E8 = .25 s, E16 = .125 s). No overshoot, spring or bounce.
- **Text** (`demo/film.js`):
  - `revealText(g,s,x,y,size,p,q)` is a clip-rect reveal: the word rises from below the baseline and leaves upward. Never a fade.
  - Each word is timed to its Whisper timestamp (`wordTimes`).
  - Knife cut: a 2 px ink line crosses the element, then it collapses to its midline (scaleY → 0).
  - `captionRow()`: 19 px medium-weight notes with a 1 px rule above, at column starts.
  - One family (Archivo), letter-spacing −2.2 % at ≥ 90 px, flush left / ragged right, giant numerals optically flush left.
- **Subtitles**: part of the layout at a column start (small grey lead-in + big bold statement). Hold ≥ max(1.8 s, speech + 0.6 s), asserted in code.
- **DON'T**: too many thin columns; rotating and labelling at once (rotate, hold, then label); dissolves; bounces; Helvetica or Akzidenz files; onsets between frames (put visual onsets on whole frames).

## 8. Isometric Infographic (`iso-infographic`)

- **Rendering**: dependency-free Canvas 2D (`demo/engine.js`, class `Iso`).
  - True isometric: `sx=(x-y)cos30°·k`, `sy=((x+y)/2 - z)·k`.
  - Painter depth `x+y+z`, with a depth-sorted queue (`box`, `prism`, `cyl`, `cone`, `roof`, `flat`, `line3`, `bill`, `text3`, `shape()`).
  - Camera = world centre + log-interpolated zoom k. The projection never rotates.
- **Three tones per face** (`tri()`): top = base mixed 20 % toward warm white; left = base; right (dark) = base mixed 22 % toward cool `#231A2C`. No outlines on solids; ink 2 px only on the infographic furniture.
  - Palette: coffee `#CF5140/#B3352B/#8C2620`, leaf `#7BA75F/#5E8C4A/#476F37`, sea `#5A9BCB/#3C7FB1/#2D6390`, mustard `#E9BE5C/#D9A53A/#B0832A`, cream ground `#F2E6D0`, ink `#2E2522`.
  - Focus + context: `desat` + `keep` grey everything except the subject.
- **Cutaway** (`cutLine`, `hatch`):
  1. A dashed cut line draws (0.3 s).
  2. The near skin slides out along its normal and fades (0.35 s, ease-out, alpha 1→0 between 10 % and 75 %).
  3. Hatched section rims fade in over the last 40 %.
  - "Nothing moves without a line leading it": a route line is drawn ahead, a leader grows before an inset opens.
- **Isotype**: icons pop with a back-ease, one per beat subdivision; count-up numbers run over the same span. Accumulation = acceleration (quarters → eighths → waves). Landing squash ~18 % + two small bounces.
  - `pin()` = dot → vertical leader → horizontal rule → text. `inset()` = circular frame-within-frame. `ring()` = rotating dashed tracking ring.
- **Type**: Jost (titles 600 caps, 0.12 em tracking; numbers 400 at ~44 px, units at half size); a 7 px halo in the ground colour on all text.
  - Subtitle is a map label card (cream, 2 px ink border, iso-cube chip, 42 px) bottom-centre; keep the bottom ~170 px clear.
- **DON'T**: perspective; outlines on solids; semi-transparent moving solids ("ghosts"; move them, don't fade them); reusing one hue for two meanings; tall objects sweeping through a pull-out (fade them in by zoom).

## 9. Assembly-Line Diagram (`assembly-line-diagram`)

- **Rendering**: per-frame SVG built in code (`demo/lib.js`), flat front elevation only (pan, tilt, push in the drawing plane, never perspective).
  - Each colour plate has its own 1–1.6 px misregistration, the same direction across the frame.
  - Faint paper grain (multiply).
  - Flat "Holmes" offset shadows: plaques 5–6 px, large shapes 14–18 px.
- **Pipes** (`pipe()`): ink edge (width + 6 px), then the colour, then a highlight stripe (0.2 × width, offset up-left, masked inside the pipe). Rounded elbows, `flange()` every so often. Width = importance.
  - Pipe colour is the legend: one spot colour per output, kept for the whole film.
- **Line weight**: `KS` ink factor ≈ `z^-0.6` when pulling back. Below scale `ZL`, small workers, plaques and text are not drawn, while the big machines stay.
- **Palette A**: paper `#F2ECE0`, ink `#1D2030`, ground `#24345A` (never black), wall `#FBF7EE`, body `#EE9F87`, vermilion `#E04A2F`, ochre `#F3B23A`, teal `#2E8D87`. Check every spot colour against the ground.
- **Motion**:
  - The belt never stops; cargo travels at constant speed and eases into stations.
  - A station starts on arrival: its machine runs, its worker does a 2-frame action, its number circle fills and pops 0.9 → 1 with overshoot.
  - Signs drop on chains and bounce once. Machines cycle on the 120 BPM grid. 24 fps.
- **Text**: Big Shoulders Display 800–900 for plaques, tags and title; Archivo for labels and subtitles; Noto Sans SC 700 ≥ 34 px.
  - Plaque: `[n] ENGLISH | 中文`. Legend tag: chip + name.
  - At most ~7 pieces of text per frame and 1 Holmes leader (dot → vertical → right angle → bold words).
  - Subtitles are "work tickets" bottom-left with a station-number stub.
- **DON'T**: perspective; gradients; soft shadows; a flowchart with no hook; text creep; hairlines at distance (no KS / level of detail); spot colours that vanish on the ground; page turns, fades, white flashes.

## 10. Extra pixel-pipeline references (not in the brief, but they hold the real low-res technique)

- **`one-bit-dither`** (`demo/pipe.js`):
  - Internal frame is always **960×540** (`RW, RH`) in HalfFloat RTs with `NearestFilter` (shading RT with `samples:4`). The canvas is upscaled with CSS `image-rendering:pixelated` (`index.html`).
  - G-buffer pass via `scene.overrideMaterial = ndMaterial(flag)` writes an octahedral normal, a surface-anchored Bayer threshold and view depth. The 1-bit pass then does luminance → `smoothstep(lo,hi)` → compare with the threshold, plus 1 px outlines from depth/normal breaks.
  - **Anti-swim**: the 8×8 Bayer threshold is computed from the object-space position × scale, projected on the dominant object axis. The octave is chosen per axis from `dFdx/dFdy`, so a cell is 1–2 screen px, blended between octaves. Large grazing planes use a screen-locked layer (`L_SCREEN`) to avoid octave rings.
  - Motion: no velocity cliffs (Hermite camera, from rest); scale moves keyed on log(distance), at most ~15 %/frame; thin repeating structure built thick (≥ 2 px).
  - Encoding: capture lossless PNG frames and encode once (low CRF, `-tune animation`). Coarse-cell transitions use powers of two only.
- **`pixel-rpg`** (DEMO.md, a 2D canvas pipeline):
  - 320×180 native indexed framebuffer, ×6 nearest.
  - "Camera moves are integer pixels; each parallax layer rounds its own offset."
  - Palettes are mapped by luminance, never by rank.

---

## SYNTHESIS: what to combine for PIXEL ENGINEERING HD

**(a) Stable pixel pipeline.** No demo does exactly this; it is built from hd-2d, one-bit-dither and pixel-rpg rules.

1. **Internal resolution with an even integer scale**: 270×480 ×4, or 540×960 ×2 for a finer "HD" look. An even factor keeps every art pixel aligned to H.264 4:2:0 chroma blocks; ×3 (360×640) bleeds colour at pixel edges.
   - Colour RT and G-buffer RT at that size: `NearestFilter`, `HalfFloatType`, no MSAA in the colour pass (MSAA invents off-palette colours).
   - Upscale with a nearest full-screen quad onto a 1080×1920 canvas, plus `image-rendering:pixelated`.
2. **Camera**: orthographic (lowpoly-island grammar: frustum height = zoom, distance ≥ 3× frustum height), or perspective fov ≤ 20° (precise-mechanism uses 20°, hardcore-info 18°).
   - Snap the camera translation to the texel grid: project the camera position on its right/up axes and round to `frustumH/RH` world units (pixel-rpg "integer pixels").
   - Render with a 1-texel margin, then shift the upscaled quad by the sub-texel remainder × scale, so pans glide at 60 fps without shimmer.
   - Orbits and zooms re-rasterise. Keep them slow and smooth, or hold the angle, and key zooms on log scale (one-bit-dither).
3. **Pixels step, camera glides** (hd-2d): the mechanism, rods and wheel angles may update at 12 fps (every 5th frame at 60 fps) for pixel-art cadence, while the camera, particles, dye fronts and labels update every frame.
   - Constant texel density (hd-2d 24 px/m idea): pick the model scale so the smallest readable part is ≥ 3–4 texels and spokes and rods are ≥ 2 texels thick (one-bit-dither: thin repeating structure crawls).
4. **Palette**: cel shading quantised to 3 tones per hue (iso-infographic `tri()`: top +20 % warm white, dark +22 % toward `#231A2C`; or precise `cel()` ×.80 cool).
   - Then snap to a fixed palette LUT of ~24–32 entries, matched by luminance.
   - Dither only gradients (steam, glow, fire, sky), with a narrow band (`dz` .22–.45) and an object-space-anchored Bayer threshold (one-bit-dither `ndMaterial`). Use no dither on flat machine faces.
5. **Outline pass at low res**: precise `film-outline.js` logic. Near side of a depth step only, 1 texel, own colour × .52 + 28 % ink. Per-part normal materials clipped by the same planes (otherwise the cut parts get outlined as if whole).
   - Use `orthographicDepthToViewZ` if the camera is orthographic (lowpoly pitfall).
   - Sprite-style selout (hd-2d `PX.outline`) for 2D pixel decals and icons.
6. **"HD" layer on top at native 1080×1920**: labels, leaders, UI, optional soft bloom and vignette (hd-2d chain), glow sprites. No film grain (mux grain 0). Lossless frames, a single encode with `-tune animation`.

**(b) Colour language** (precise-mechanism roles; one accent only):
- Light neutral `#DDD8CF` on ground `#F3F0EA` for frame, chassis and boiler shell.
- **Energy = warm yellow `#E6B94F`**: firebox, fire, hot gas, tubes.
- **Transmission = grey-green `#79B09F`**: steam pressure, cylinders, pistons, rods, wheels.
- **Control = grey-violet `#8A97D4`**: regulator, valve gear, reverser, gauges.
- **Accent `#E8472A`**: only the protagonist at its moment (e.g. the slide valve opening).
- Ink `#25282D`. A light-neutral variant: hardcore-info paper `#F6F5F0`.
- **Showing the flow**:
  - precise *dye front* (sphere from an origin, wet rim, in energy order: firebox → boiler → steam pipe → cylinder → wheels);
  - hardcore-info *path parameter*: a `vS` attribute along steam pipes, `uPath` with a lighter head, `uUmax` flood/drain at the cylinder;
  - assembly-line pipes (ink edge + colour + highlight stripe; pipe colour = legend);
  - iso rule "a line leads every movement";
  - focus mode: everything else falls to neutral.
- **Particles**: hd-2d deterministic `particles(n, fn(i,t,o))` (steam puffs, sparks, smoke), sized in whole texels and quantised to the palette.
- Truth: one master clock `SPEED` curve integrated (precise `motion()`); piston, crank and wheel angles derived exactly, slow motion stated on screen.

**(c) Section caps**:
- Clipping planes with `clipIntersection:true` wedges (precise `cutSet()` / `setWedge()`) on the housings only (boiler, firebox wrapper, smokebox, cylinder block, steam chest). Never cut the revealed parts.
- Caps by the back-face trick (`!gl_FrontFacing` → cap colour), hatched at 45° **in world units on the cut plane** via the ray–plane intersection (precise FS lines 78–96). Hatch period ≥ 3 texels.
- Separate hatch or colour per material (hardcore-info: metal | plastic). Here: steel / firebrick / water inside the boiler.
- Requirements: closed meshes, DoubleSide.
- If the cap must carry correct depth (outlines, particles behind it), use stencil caps (three.js `webgl_clipping_stencil` pattern) instead. No demo uses stencils.
- Reveal timing (iso): cut line 0.3 s → skin slides along its normal 0.35 s ease-out → hatch rims fade in over the last 40 %. Section sweep (hardcore-info): a plane travelling along the boiler.
- **Explode**: teardown `pop` up / `eio` down, stagger 0.15–0.2 s top first, close bottom first ~1 s per layer, frozen during macros; or precise `lift()` by system.

**(d) Swiss labels** (native res, HTML/Canvas overlay re-projected from 3D anchors each frame; anchors rounded to the ×4 texel grid so leaders land on art pixels):
- Vertical grid (our adaptation of 12 col / 96 margin / 24 gutter / 24 baseline): 6 columns, ~72 px margins, 24 px gutters, 24 px baseline.
- One family (Archivo or Inter) plus IBM Plex Mono for figures and units; flush left; −2.2 % tracking ≥ 90 px.
- Motion: `cubicBezier(.7,0,.2,1)` snaps landing on the beat, `revealText` clip reveals, knife-cut deletions, `captionRow` 19 px notes with 1 px rules, `FIG. n · …` tertiary line.
- Precise three text levels; one primary at a time; leader → colour dot → text.
- Assembly-line caps: ≤ 7 text items and 1 leader per frame.
- Keep the subtitle corner and the bottom ~170–200 px clear.

---

## LICENCES (commercial-use check)

| Asset | Used by | Licence | Commercial? |
|---|---|---|---|
| Library code (`core/`, demo JS, e.g. `film-outline.js`, `px.js`, `pipe.js`, `ease.js`) | all | MIT (LICENSE §4, REUSE.toml) | **Yes**, keep the MIT notice when copying |
| Docs (`*.md`: STYLE, DEMO, this study's paraphrases) | all | **CC BY-NC 4.0** + extra permission to follow and adapt them for your own films (commercial included) and ship adapted versions inside that film's project files | **FLAG**: OK for making the film; do not publish, sell or productise the docs or this study outside the project without LemoLab's commercial licence |
| Demo films, posters, stills | n/a | CC BY 4.0 | Don't reuse; not needed |
| Films we make | n/a | "yours, commercial included, no credit needed" (LICENSE) | Yes |
| Fonts: Inter, IBM Plex Sans/Mono, Noto Sans SC, JetBrains Mono, Archivo, DM Serif Display, UnifrakturMaguntia, Jost, Josefin Sans, Quicksand, Cinzel, Cormorant Garamond, Architects Daughter, B612/B612 Mono, Allura, Big Shoulders Display, Anton, Newsreader, LXGW WenKai, Noto Serif SC | per demo `fonts/OFL*` | SIL OFL 1.1 | **Yes** in films. Ship the OFL text with any font files; never sell the fonts alone. `lowpoly-island` and `assembly-line-diagram` keep no OFL text in repo (fetched): add it yourself |
| `core/fonts/` ZCOOL KuaiLe, Fredoka, Lilita One, IM Fell English (`core/fonts/OFL.md`) | library | OFL 1.1; Lilita One and IM FELL have **Reserved Font Names** | Yes; rename if you modify the files |
| Special Elite | one-bit-dither | Apache 2.0 | Yes |
| HDRIs and textures: `photo_studio_loft_hall_2k.hdr` (teardown), `lythwood_lounge_2k.hdr`, walnut, `desk_lamp_arm_01`, `tea_set_01` (`core/assets/polyhaven/SOURCES.md`) | teardown | CC0 (Poly Haven) | Yes |
| Samples: VSCO 2 CE, VCSL (Versilian), FreePats, Karoryfer (`core/audio/INSTRUMENTS.md` §4) | precise, hardcore-info, teardown, blueprint, iso, assembly, one-bit | CC0 1.0 | Yes (credit optional) |
| **Salamander Grand Piano V3** (`piano`) | none of these demos | **CC BY 3.0** | Yes, but **attribution required** if used |
| **MuldjordKit** (`drum_kit`) | swiss-motion | **CC BY 4.0** | Yes, but **attribution required** (swiss-motion puts it on the end card) |
| FreePats pack photos | n/a | some CC BY-NC | Already deleted from the packs; audio only |
| Music "Precipice", Scott Buckley | hd-2d | CC BY 4.0 | Yes with attribution; it is the demo's own track, so don't reuse it |
| Kokoro-82M model + voices (`core/tts/KOKORO-SOURCES.md`), kokoro-onnx, faster-whisper | all narrated demos | Apache 2.0 / MIT / MIT | Yes (not covered by the LemoLab commercial licence, but Apache is permissive) |
| Corne keyboard CAD (crkbd) | teardown | CC BY 4.0 / MIT | n/a for us |
| occt-import-js | teardown tool | LGPL-2.1 | Not shipped; n/a |
| Microsoft Edge TTS / Doubao narration (6 films) | not these styles | excluded | n/a. **Don't use Edge TTS or Doubao for commercial work** |
| Trademarks and characters | n/a | none licensed | **FLAG**: "HD-2D" is Square Enix's term and trademark; don't use it as a title or brand. Octopath, Townscaper, Monument Valley, Fritz Kahn and Nigel Holmes are grammar references only. Clawd (Anthropic) is excluded. Don't copy the "LemoLab × Claude Opus 5.5" demo credit or the demo end cards |

Nothing in these nine demos needs an image generator, and no demo asset is unsafe for commercial use once the attribution items above are respected.
