# Mediterranean Low Poly · 地中海低多边形 — Style Prompt

Made from a blank page; techniques from Low-poly Isometric Island (lowpoly-island) in Lemo-Opuscar.
Default size: 1080×1920 (vertical), 30 fps.

> Premium stylised low-poly 3D: characters and places folded from flat matte facets, lit by warm Mediterranean sun, shot with cinematic perspective lenses.
> References (grammar only): contemporary independent games with faceted art direction, geometric sculpture and papercraft, Mediterranean vernacular architecture (piazzas, arcades, shutters, terracotta roofs). Never copy their characters, designs, levels, logos or type.

**Status: DRAFT — waiting for the character-design approval. Not yet saved to `~/lemo-my-styles/`.**

## 1. Essence, and what it is not

A world and its characters built entirely from **flat-shaded triangles**: every facet is one matte plane of one colour, so form is read from how light falls on each fold. Characters are fully three-dimensional, slender and geometric, with articulated rigs and expressive faces; sets are stylised Italian piazzas. The camera is a **perspective** film camera (medium shots, close-ups, two-shots, dollies, occasional wides), never only isometric.

Not 2D or 2.5D; not a smooth-shaded Disney/Pixar look (no rounded normals, no subsurface, no oversized baby eyes); not preschool; not voxel/Minecraft; not flat illustration; not photoreal animals; no black outlines.

## 2. Materials & rendering

- **Geometry**: deformed icosahedra (detail 1–2) for heads, hands, feet, ears; ring tubes (5–10 sides, alternate rings rotated half a step so sides fold into zig-zag triangles) for limbs, torsos and clothing; extruded plates for lapels, scarves, eyelids, shirt fronts. Vertex jitter is hashed from position: deterministic.
- **Facets**: non-indexed geometry, one colour per triangle (vertex colours), lightness jittered ±3–4.5 % per facet. No textures anywhere.
- **Materials**: `MeshStandardMaterial({ flatShading: true, roughness ≈ .92, metalness: 0 })`. Matte only.
- **Faces**: eyes are layered flat polygons (sclera, iris, inner iris, pupil, two highlights) clipped to an almond on the CPU each frame; lids are fur-coloured plates that close by scale; the jaw is skinned into the head so the head stays one closed faceted surface; the mouth is a dynamic polygon (dark interior, tongue, upper teeth).
- **Post**: MSAA → **GTAO** (draws the folds between facets and garments) → physical depth of field (subtle; on close-ups only) → light bloom → warm grade and vignette → Neutral tone mapping. 2× supersampling for finals.
- **Shadows**: one soft key shadow (PCF soft), lifted by a sky-blue hemisphere fill and a warm bounce; a warm rim light separates silhouettes.

## 3. Colour logic

- **Brief palette** (exact): terracotta `#D17A42`, olive `#536B46`, mustard `#DDB044`, sand `#E9DEC8`, Mediterranean blue `#354C63`.
- Derived tones only from those: Milo orange `#D98A4E`, tabby `#B0622F`, cream `#F4EEDF`, lapel olive `#6F8A5E`, trouser blue-charcoal `#3B4756`; Paco grey `#8E8C8F`, light `#D9D3C9`, pink `#E3A092`, rib mustard `#B98E2E`.
- Warm and sunny, medium contrast. **No black**: the darkest values are shadow, AO, pupils and mouth interiors.
- Each character owns one garment colour (Milo olive, Paco mustard) so they read at thumbnail size.

## 4. Type & subtitles

- Titles: Josefin Sans (OFL), caps, wide tracking. Labels and running text: Quicksand (OFL).
- Karaoke subtitles: **Spanish in gold, Italian in green**, word-by-word highlight synced to the vocal; safe area above the bottom 18 % of the vertical frame; never over a mouth during singing.
- Vocabulary cards: the 3D object plus "ES → IT" pair, entering when the word is first sung.

## 5. Motion quality

- On ones at 30 fps. Poses always blend (eased keyframes), never switch inside an `if`.
- Anticipation → action → follow-through on gestures; tails and ears carry overlap and settle.
- Speech: visemes from the vocal timing (vowel-led for Spanish and Italian), jaw + lip shape + teeth; blinks every 2–6 s, never on a sung vowel peak.
- Music: groove from the hips and shoulders on the beat grid, varied per bar; **no repetitive bouncing**, no static characters.

## 6. Camera grammar

`THREE.PerspectiveCamera`; lenses 14–32° vertical fov. Shot sizes from `assets/cameras/presets.js` (extreme wide → extreme close).

| Move | Expresses | Use |
|---|---|---|
| Slow dolly in | attention, a new word lands | vocabulary reveal |
| Two-shot, bodies cheated to camera | conversation, eye contact | dialogue |
| Over-the-shoulder | who listens | answers, reactions |
| Close-up on mouth/eyes | the sung word | key lyrics |
| Lateral track along the piazza | travel, a list | sequences of words |
| Occasional wide | place, scale, the piazza alive | openings, breaths |

Transitions: cuts on downbeats, match cuts on a gesture, a camera move through an archway or across an object. No generic wipes or dissolves.

## 7. Sound palette

The master soundtrack is the user's and is never regenerated or altered. Added sound (if any) is minimal foley under it: steps on stone, café cups, a fountain, swallows; all synthesised and kept below the music.

## 8. Native moves

- **Facets as light**: a sun or cloud passing re-colours every facet — mood without changing the model.
- **Fold-in vocabulary**: the 3D object of a new word assembles from facets, then the ES → IT card settles beside it.
- **Piazza as stage**: shutters, café umbrellas and balconies open on the beat.

## 9. Pitfalls of the medium

- A flat lid or eye plate tilted too far from the head surface sticks out of the silhouette at three-quarter views → orient eye groups close to the surface normal (`flat` ≈ .2–.3) and keep lids ≤ 1.07× the eye.
- Trousers poke through a jacket or sweater hem → hem radius ≥ 1.07× hip radius and trouser top ≤ .9× waist.
- Colour regions chosen per facet make star-shaped edges on small parts (ears) → use a separate polygon plate for clean inner shapes.
- `perspectiveDepthToViewZ` is correct here (perspective); the island base needed `orthographicDepthToViewZ`.
- DOF focused on the head joint blurs the face → focus on the eyes.
- Software WebGL (no GPU) costs ~4–8 s per 1080p frame with GTAO + 2× SSAA: budget renders accordingly.

## 10. Engine

In this project: `engine/facet.js` (blob, tube, plate, per-facet paint), `engine/palette.js`, `assets/characters/rigs/rig.js` (skeleton, hands, poses, blending), `assets/characters/rigs/face.js` (eyes, lids, brows, jaw skin, mouth, ears), `assets/characters/models/{heads,body,milo,paco}.js`, `assets/lighting/studio.js`, `assets/cameras/presets.js`, post from `$LIB/core/three/post.js`. Technique base: `$LIB/styles/lowpoly-island/` (flat shading, facet jitter, GTAO seams, post chain).

## 11. Variation space

Free in every film: the story and song, the piazza or other Mediterranean set (harbour, market, rooftop, olive grove), time of day, shots and pacing, which vocabulary objects appear.
