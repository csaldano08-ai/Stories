# Reference Digest: Crime Trace (personaggi e ambienti)

Target: three.js r170 (verificato `0.170.0` in `UNSOLVED_ARCHIVES_STUDIO/node_modules/three`), Chromium headless con SwiftShader, nessuna GPU, nessun Blender.
Legenda: **[3JS sì]** si reimplementa in three.js/Node · **[3JS parz.]** solo l'idea o una parte · **[3JS no]** richiede Blender.

## 0. Fonti e limiti di accesso
- **EL4CTEO/blender-skills**: il `git clone --depth 1` è riuscito (scratchpad `bs_clone/bs_repo`), commit `ab601e2` del 2026-11-27. `plugin.json` e `CHANGELOG` riportano la **v1.3.4**, mentre il frontmatter di ogni SKILL.md è fermo a `version: "1.2.0"`. Ho letto solo i file: nessuno script è stato eseguito.
- Le 5 copie installate in `/root/.claude/skills/blender-*` coincidono con il repo attuale. L'unica differenza è un file `LICENSE.upstream` in più.
- **Lemo-Opuscar** (`/root/lemo-opuscar`, package 2.0.0, dipendenza `three ^0.170.0`): ho letto STYLE.md e DEMO.md dei 7 stili, più TECHNIQUE.md, DIRECTOR.md e LICENSE.
- **Non accessibile**: le cartelle `demo/` dei 7 stili non esistono in locale (solo `brick-toy`, `cel-anime-80s` e `rubber-hose` hanno il proprio `demo/`). Quindi `engine.js`, `kit.js`, `motion_check.mjs`, `post.js` (tilt-shift) ecc. sono noti solo dalla descrizione nei .md.
- Non ho visto i video demo né i media in `docs/comparison/` del repo Blender. Non ho verificato i tempi di rendering su SwiftShader.

## PARTE 1: blender-skills (MIT © 2026 EL4CTEO)

### 1.1 Skill presenti (28): `name:` = nome cartella in tutti i casi
Requisito del repo (README; `compatibility` di `blender-core`): **"Blender 5.2 LTS or newer, verified on 5.3"**. CHANGELOG 1.3.0: test superati su 5.3.0, CI su 5.2.3 e 5.3.0.
- **Blender 5.3 nella description**: `blender-addon-development`, `blender-animation`, `blender-character-rigging`, `blender-clothing`, `blender-environment-kits`, `blender-export-pipelines`, `blender-facial-shapekeys`, `blender-geometry-nodes`, `blender-hair-grooming`, `blender-hardsurface-modeling`, `blender-lighting-lookdev`, `blender-pbr-materials`, `blender-pipeline-automation`, `blender-rendering`, `blender-retopology-uv`, `blender-sculpting`, `blender-simulation`, `blender-stylized-npr`, `blender-texture-baking`, `blender-texturing`, `blender-time-of-day`, `blender-video-editing`, `blender-weather-fx`, `blender-workflow-recipes`.
- **"5.2+"**: `blender-core`.
- **Nessuna versione nella description** (vale quella del repo): `blender-asset-qa`, `blender-game-optimization`, `blender-scene-setup`.
- Le skill che servono a noi esistono tutte: rigging, environment kits e rendering inclusi.

### 1.2 Stylized NPR (`blender-stylized-npr`, `scripts/toon_setup.py`)
- **Bande**: 2 (luce/ombra) o 3. La banda media scatta a `threshold + 0.45`, con colore = metà tra ombra e base. Default `--threshold 0.0` su N·L, `--softness 0.02` (mezza larghezza del bordo; con 0 compare aliasing). **[3JS sì]** `MeshToonMaterial`+`gradientMap` (presente in r170) o ShaderMaterial con `smoothstep`.
- **Ombra**: colore base × tinta, default sRGB **(0.6, 0.55, 0.75)** (lineare ≈ 0.32, 0.27, 0.52). La regola: "cool and saturated, never grey/black" perché le ombre grigie sembrano sporche. **[3JS sì]**
- **Specular duro**: disco Blinn con N·H > `1 − spec·0.03` (bordo 0.002), solo sul lato illuminato, in mix SCREEN. Valori: 0.2–0.4 per capelli/metallo, **0 per la pelle**. **[3JS sì]**
- **Rim**: Layer Weight "Facing" (blend 0.5) > `1 − rim·0.35`, bordo 0.02, solo sul lato illuminato, forza 0.6 in SCREEN. Esempio del README: `--rim 0.4`. **[3JS sì]** con fresnel `1−|N·V|`.
- **Illuminazione `key`**: N·L contro un solo sole; "how engine toon shaders work". La modalità `scene` (Shader to RGB) funziona solo in EEVEE. **[3JS sì]** per `key`.
- **Outline a scafo invertito**: Solidify, offset 1 (solo verso l'esterno), normali invertite, materiale dedicato, backface trasparente. Spessore default **0.004 m**, regola **2–6 mm su un personaggio di 1.75 m**, colore sRGB (0.05, 0.04, 0.06). Assottigliarlo in punta tramite vertex group, 0 dentro la bocca. **[3JS sì]** con `OutlineEffect` (r170) o un secondo mesh `BackSide` spostato lungo la normale.
- **Normali smussate per l'outline**: normale media per posizione (saldatura a 1e-5), in tangent space, codificata `0.5+0.5n` nel vertex color `NPR_OutlineNormal`; si decodifica con `n = TBN·(c·2−1)`. Così gli spigoli vivi non aprono buchi nello scafo. **[3JS sì]** (calcolo in Node e attributo custom).
- **Limiti dello scafo**: mancano linee sulle intersezioni e sulle pieghe interne, per cui il repo indica Line Art/Freestyle. **[3JS parz.]** con un pass post di bordi su depth/normal; Line Art, Freestyle e Grease Pencil sono **[3JS no]**.
- **Volti anime**: normali custom trasferite da un ellissoide proxy (Data Transfer `POLYINTERP_NEAREST`), oppure una texture SDF per l'ombra del volto campionata con l'angolo della luce. **[3JS parz.]**: ellissoide in Node, mappa SDF nello shader.
- **Colore**: view transform **Standard**, perché AgX/Filmic desaturano i colori piatti. In three.js: `NoToneMapping` + `outputColorSpace = SRGBColorSpace`. Bloom e AO "fight the flat look": mondo scuro e uniforme, una key più al massimo una rim.
- **Unlit glTF**: Background shader → `KHR_materials_unlit`. L'Emission invece esporta come emissive su base nera.

### 1.3 Character Rigging (`blender-character-rigging`)
- **Mesh di partenza**: scala applicata, rivolta a −Y, piedi a Z=0, centrata su X=0. T- o **A-pose (30–45° deforma meglio le spalle)**.
- **Strati di ossa**: `DEF` (le sole esportate e pesate), `ORG`, `MCH`, controlli. Suffissi `.L`/`.R` obbligatori, nomi unici ASCII. Spina 3–5 ossa, collo 1–2. Twist bone su braccio e avambraccio contro l'effetto "candy-wrap". `root` all'origine, Y avanti, senza pesi.
- **Giunti**: sul pivot di rotazione (dentro il volume). Gomito e ginocchio leggermente pre-piegati (gomito indietro, ginocchio avanti) "so the IK solves the right way". Roll mirrored tra L e R. **[3JS sì]** come regola per costruire lo `Skeleton` e il `CCDIKSolver` (r170).
- **Pesi**: ≤ 4 influenze (≤ 8 su PC), normalizzati, eliminati quelli < 0.01. Blend 50/50 sulla linea del giunto, sfumato su 1–2 edge loop. Testa rigida al 100% sopra la mascella. Gli oggetti di scena vanno al 100% su un solo osso. **[3JS sì]** (skinning in Node: 4 influenze = limite nativo di `SkinnedMesh`).
- **Skin automatico** (`bind_mesh.py`): bone heat, con fallback su un proxy voxel (voxel = dim. max/150). **[3JS no]**. In alternativa: pesi per distanza/capsula calcolati in Node.
- **Stress test** (`stress_poses.py`): f10 braccia alzate ±70°, f20 braccia avanti ±60° + gomiti 130°, f30 anca −90° + ginocchio 120°, f40 accovacciato (cosce −100°, tibie 130°), f50 torsione spina 45° + testa 70°. Asset-QA aggiunge: gomito 140°, ginocchio 150°, spalla alzata. **[3JS sì]** per il nostro QA.
- **Joint limits**: il repo **non ha** una tabella di limiti articolari. Ci sono solo questi angoli di stress e i controlli di Rigify.
- **`rig_check.py`**: segnala come errore trasformazioni non applicate, ossa di lunghezza zero, vertici senza pesi o con più di N influenze. Come warning: più radici, ossa L/R spaiate o con roll asimmetrico, constraint su ossa DEF, più di 300 ossa deform. Liste di nomi: UE (`pelvis`, `spine_01..03`, `neck_01`, `clavicle_l`, `upperarm_l`, `lowerarm_l`, `hand_l`, `thigh_l`, `calf_l`, `foot_l`, `ball_l`…), Roblox R15 e Unity Humanoid.
- **Facciale** (`blender-facial-shapekeys`): per lo stilizzato/mobile bastano ossa (mascella + occhi), "almost always right". Blendshape ARKit 52 o 15 visemi Oculus, con nomi esatti case-sensitive e range 0–1. **[3JS sì]** come morph target.

### 1.4 Animazione (`blender-animation`)
- **Flusso**: blocking (CONSTANT, pose chiave contact/down/passing/up) → breakdown → spline (BEZIER, auto-clamped) → polish. Il polish comprende overlap, archi, *moving hold* ("never a perfectly frozen character") e piedi bloccati con IK. **[3JS sì]** come metodo.
- **Clip**: una action per clip (`<Rig>_<Clip>`), autorate a 30 o 24 fps, quaternioni per le ossa di gioco, niente scala animata sulle ossa. Root motion sull'osso `root`, oscillazione sui fianchi.
- **Loop check** (`loop_check.py`): c'è un **pop** se ultimo ≠ primo oltre **0.5°** o **1 mm** per osso (spazio armatura). L'**hitch** è misurato sulle velocità angolari dei 4 step attorno alla giunzione: `kink` = jerk > tol e > max delle accelerazioni adiacenti; `dip` = stessa direzione, ma velocità min < 0.5 × max. `--fix` copia i valori del primo frame sull'ultimo. **[3JS sì]** (è una pura analisi di `AnimationClip`).
- **Foot-lock**: nessuna soglia numerica. La regola è "fix foot sliding with IK pins and then bake". **[3JS sì]** con contatto quando y del piede < ε, poi IK pin.
- **Retarget** (`retarget.py`): ogni osso target riceve il **delta di rotazione world dalla rest** dell'osso sorgente applicato alla propria rest. La traslazione dei fianchi è scalata per il rapporto delle altezze dei fianchi. Misura dichiarata: rig stile Mixamo → rig Rigify con gambe +15%, 17 ossa, **< 0.1° di errore**. Le rest pose devono corrispondere (T contro A è la differenza che conta di più). **[3JS sì]**: algoritmo replicabile, e r170 ha `SkeletonUtils.retargetClip` e `BVHLoader` (correzione all'audit precedente, che metteva il retarget BVH tra le cose "Blender-only").
- **Bone map automatica**: toglie i prefissi `mixamorig\d*:`, `def-`/`org-`, `cc_base_`, `bip01`, `b_`, `bn_`. Riconosce i lati `left/right`, `.l/.r`, `_l/_r`. Canonici: hips/pelvis, shoulder/clavicle/collar, upperarm/arm, forearm/lowerarm, hand/wrist, thigh/upleg, shin/leg/calf, foot/ankle, toe/toebase/ball. Le catene di spina di lunghezza diversa si mappano in proporzione. Parti chiave obbligatorie: hips, upperarm, forearm, thigh, shin, head. **[3JS sì]**
- **Pulizia mocap**: decimazione delle chiavi 0.3–0.5, smooth/Butterworth. BVH importato con `global_scale=0.01` se in cm.
- **NLA** (strip REPLACE/ADD/COMBINE) e pose library: **[3JS parz.]**, l'equivalente è `AnimationMixer` con layer e additive (`AnimationUtils.makeClipAdditive`).

### 1.5 Environment kits (`blender-environment-kits`, `kit_check.py`)
- **Griglia**: snap **0.5 m**, moduli 1/2/4 m. Muri interni alti 3–4 m. Occhio a 1.6 m (giocatore ~1.8 m). Porte ≥ 1 × 2.2 m. Pavimenti 4 × 4 m. Scale con alzata 0.18 m e pedata 0.28 m. **[3JS sì]**
- **Pivot**: `corner` di default (`bottom-center` e `center` in alternativa). Le impronte devono essere multipli della griglia (tolleranza 1 mm); spessori e trim possono uscire dalla griglia. I vertici di cucitura stanno sulla griglia.
- **Texel density**: entro il **25%** della mediana del kit (default texture 2048). Prefisso `SM_`.
- **Contro la ripetizione**: trim, decal, varianti ruotate o specchiate (lo specchio inverte le normali), trim sopra i giunti.
- **Scatter**: Poisson con densità per m² (rocce 0.01–0.1; il resto riguarda la vegetazione, che a noi non serve). **[3JS sì]** come Poisson in Node e `InstancedMesh`.

### 1.6 Asset QA (`blender-asset-qa`, `qa_check.py`)
- **Z-fighting**: facce parallele (|n·n'| ≥ 0.999) entro `--eps` **1 mm** (5 mm per scene grandi, 0.2 mm per gioielli). Fix: eliminare il doppione o spostare di **≥ 2–5 mm**. Decal (texturing): offset **2 mm**, "never 0".
- **Floating**: isola che non tocca nulla entro `--tol` **2 mm**. Le parti `enclosed` (occhi) sono ammesse. Le isole `inside_out` vengono trovate con ray parity.
- **Altri controlli**: `back_to_back`, `nonmanifold`, `boundary`, `degenerate` (1e-4), `duplicate_verts` (1e-4), `ngons`, scala non applicata o negativa, `ground_z ≠ 0`, slot materiale vuoti, mappe dati in sRGB.
- **Profili**: `game` (default), `render` (lenient), `print`, `roblox` (20k tris). Oltre `--max-tris` **300k** i test z-fight/floating vengono saltati.
- **Controlli manuali**: silhouette alla distanza camera, interpenetrazioni (gamba nel sedile), geometria nascosta, deformazione agli estremi. Sempre un review sheet multi-angolo + wireframe, con un colore per oggetto per vedere i pezzi staccati. **[3JS sì]**: tutto riproducibile in Node con un BVH (es. three-mesh-bvh, che non è installato in `node_modules`) e render di review sheet.

### 1.7 Rendering, luce, atmosfera (`blender-rendering`, `-lighting-lookdev`, `-time-of-day`)
- **Cycles/EEVEE**: preset preview 64 spp / final 512 / product 1024, EEVEE 16/128. **[3JS no]**, sono numeri non trasferibili. "EEVEE in background still needs a GPU": anche lì vale l'idea di avere un fallback per macchine senza GPU.
- **Color management**: Khronos PBR Neutral ↔ three `NeutralToneMapping` (presente in r170). Standard per grafica e toon. Esposizione invece della potenza delle luci. **[3JS sì]**
- **Luci**: 3 punti con key a 45° di lato e 30–40° di altezza, fill opposta a ⅓, rim dietro. Ritratto: key morbida dall'alto-fronte, rim/hair light, catchlight negli occhi. Lenti 24–35 mm per interni, 50 mm naturale, **85–135 mm** per ritratti; DOF f/2.8–5.6 a scala reale. Sole a 0.5° (ombra netta) o 2–5° (morbida). **[3JS sì]**
- **Notte/mood**: ambiente freddo 7000–9000 K contro pratiche calde 2000–3000 K. Mood `horror`: luna bassa a 12°, ciano malato, nebbia a 35 m radente (1.5 m), saturazione 0.55, "one motivated source (a flickering bulb)", vignetta profonda. **[3JS sì]**
- **Nebbia**: σ = 3.912 / visibilità (Koschmieder). In three.js `FogExp2` è quadratico, quindi densità ≈ 1.978/V (derivazione, coerente con l'audit precedente). **[3JS sì]**

### 1.8 Ottimizzazione ed export (`blender-game-optimization`, `-export-pipelines`, `-retopology-uv`, `-texturing`, `-hardsurface-modeling`)
- **Budget "Web (three.js/Babylon)"**: hero 10–30k tris, prop 1–10k, 1–2 materiali, texture max 2048, ≤ 100 ossa (`mesh_stats.py`: `char_tris 30000`, `prop_tris 10000`). Scena web: GLB hero ≤ 2–5 MB, scena ≤ 10–20 MB, ≤ 50–100 draw call su mobile web.
- **LOD**: rapporti **0.5 / 0.25 / 0.125**, switch a screen size 0.5/0.25/0.125. Stesso pivot, stessi bounds, materiali uguali o fusi da LOD2. Ossa di dita e volto rimosse da LOD2. **[3JS sì]** con `SimplifyModifier` + `THREE.LOD`.
- **Vertex split**: ogni seam UV o hard edge duplica vertici; sul GPU 1.5–3× i vertici Blender. Regola: hard edge = seam.
- **Memoria texture** (RGBA8 + mip): 1k = 5.3 MB, 2k = 21 MB, 4k = 85 MB. ORM impacchettato (glTF: G = roughness, B = metallic, R = occlusion).
- **Atlas/trim sheet**: 2048² o 4096², strisce da 32/64/128/256/512 px, gutter 4–8 px. Margini UV: 1k → 4 px, 2k → 8 px, 4k → 16 px. Texel density in px/m: terza persona 512 (256 mobile), FP ambiente 512–1024, top-down 128–256; spread ≤ 1.3, hero entro 2×.
- **Prop hard-surface**: segmenti per cilindri 6–8 (piccoli), 12–16 (maniglie), 24–32 (grandi), 48+ (primo piano), in multipli di 4/8. Bevel 0.5–2% della parte; Weighted Normal "FACE_AREA" peso 50.
- **Preset glTF** (`GLTF_BASE`): GLB, Y-up, `export_influence_nb=4`, solo ossa deform, `export_leaf_bone=False`, `export_animation_mode="ACTIONS"`, morph attivi. Il preset `web` aggiunge **WebP q85 + meshopt**; Draco o KTX2 sono opzionali. **[3JS sì]** con `GLTFExporter` + gltf-transform in Node; `meshopt_decoder` è in r170.

### 1.9 Licenze, asset e mocap nel repo
- **Licenza**: tutto MIT © 2026 EL4CTEO. Il template add-on dichiara `GPL-3.0-or-later` (solo per gli add-on generati).
- **Media inclusi**: solo `assets/banner.png`, `icon.svg`, `social.png` e `docs/comparison/media/*.mp4|.webp` (confronti promozionali).
- **Mocap**: **nessun dato mocap incluso**, nessun file BVH, CMU o Mixamo. Mixamo compare solo come convenzione di nomi (`mixamorig:`) e come parametro di import FBX. Il repo **non dice nulla** sui termini d'uso di CMU o Mixamo: vanno verificati altrove prima di usarli.
- HDRI suggeriti: Poly Haven, indicato come **CC0**.

## PARTE 2: Lemo-Opuscar

**Licenza**: i `.md` sono CC BY-NC 4.0, con un permesso aggiuntivo per leggerli, seguirli e adattarli nei propri film, anche commerciali. Il codice (`core/`, `tools/`, `demo/`) è MIT; i film demo sono CC BY 4.0. Il TTS Edge della demo *Isometric People Scene* è escluso da ogni licenza.

| Nome nel brief | id reale | Tecnica di render (dai .md) |
|---|---|---|
| Low-poly Isometric Island | `lowpoly-island` | three.js, camera ortografica, GTAO |
| Isometric People Scene | `isometric-picture-book` (titolo STYLE.md) | Canvas 2D isometrico; non è `iso-infographic` |
| Paper-cut Lightbox | `paper-lantern` (titolo STYLE.md) | three.js 0.170, SSAA 2×, ombre VSM, DOF + bloom custom |
| Visual Investigation | `visual-investigation` | Canvas 2D |
| Archive Light Table | `archive-lighttable` | WebGL2 (immagine) + canvas 2D (segni) |
| Tilt-Shift Miniature | `tilt-shift` | three.js, DOF a banda |
| 3D Map Explainer | `map-explainer` | three.js, ombre cotte (baked) |

Per la variante D sono utili anche gli altri candidati: `papercut-red` (sagome articolate) e `paper-popup` (attori di carta piatti).

### 2.1 lowpoly-island
- **(a) Figure**: nessuna figura umana nella demo. Per i prop: case 0.92 di larghezza, 0.62 per piano, tetto a prisma con sporgenza 0.08; pini come coni a 6 lati; alberi come icosaedri detail 0.
- **(b) Shading**: `MeshStandardMaterial({flatShading:true, roughness≈.9})`, **senza texture**, jitter di luminosità ±4% per tile, gap del 1.5% tra tile.
- **(b) Z-fight**: il top cap è spesso 0.16 e la colonna laterale va affondata 0.1 sotto di esso.
- **(b) Post**: MSAA + depth → **GTAO obbligatorio** (raggio 0.7, scala 1.5) → sky/haze → tilt-shift leggero ai bordi (max 3 px) → bloom (soglia 0.95, forza 0.22 di giorno / 0.5 di notte) → grade pastello (saturazione 1.04–1.1) → tone mapping Neutral.
- **(b) Colore**: "no outlines, no black; shadows and AO are the only darks". Il tempo del giorno è un set di colori a keyframe; di notte sono luminose solo le emissive calde (`#ffc676`).
- **(b) Camera ortografica**: frustum height = zoom; distanza ≥ 3× l'altezza del frustum. Elevazione circa 20–25° (banda di cielo larga) o circa 50° (lettura da mappa). Usare `orthographicDepthToViewZ` invece di `perspectiveDepthToViewZ`.
- **(b) Moto**: pop `1 − e^(−9s)·cos(17s)`; caduta 2.4 unità in 0.22 s con rimbalzo e squash `1 − 0.16·e^(−12s)·cos(26s)`.
- **(c) Costo**: render 3840×2160 con SSAA 2× + GTAO, 1272 frame, 3 worker; tempi non dichiarati. Il GTAO renderizza sprite e trasparenti come quad pieni, quindi vanno nascosti durante il pass AO.

### 2.2 isometric-picture-book (Isometric People Scene)
- **(a) Figure**: billboard ancorati ai piedi, **1.6–1.8 m**, viste **di spalle, senza volto né mani**. Testa tonda scura con uno spicchio di pelle all'orecchio, torso in due toni, gambe separate, scarpe scure, opzionali capelli lunghi/gonna/trolley.
- **(a) Camminata**: gambe a forbice nel piano schermo, braccia in contro-oscillazione, ~1.5 m/s. Mai oltre ~3 m/s; ~6 m/s (0.2 m/frame) si legge come teletrasporto.
- **(a) Seduti e file**: dei seduti si vedono solo spalle e nuca sopra uno schienale basso. Coda a ~0.75 m tra i piedi; nessuno a meno di 0.35 m (`motion_check`). Per sedersi: un passo indietro, poi di lato, poi seduto.
- **(a) Simulazione**: la folla è simulata una volta, in modo deterministico, e campionata **con interpolazione**. Le figure non si mostrano mai mentre camminano verso la camera (la vista di schiena sembra sbagliata).
- **(b) Solidi**: **tre toni per colore** (top schiarito verso la carta, faccia +y = base, faccia +x scurita verso un'umbra calda). Niente outline, ombre, texture o glint. Le ombre vanno verso l'umbra, "never toward grey or violet".
- **(b) Cut-away**: muro vicino tagliato basso, coperchio incernierato sul bordo lontano, vetro tagliato a parapetto. Il sorting si fa per impronta a terra (x+y), mai per centro del box, altrimenti lo schienale finisce sopra il passeggero.
- **(b) Occlusione**: un oggetto alto H nasconde il pavimento per H metri dietro di sé. Una figura scompare del tutto entro H − 1.7 m.
- **(b) Palette**: carta `#F1E8D8`, inchiostro `#2A2E29`, un solo accento `#D0573A` solo dove c'è la regola, 4 colori di maglia smorzati.
- **(c) Costo**: "≈ 30–60 ms per 1080p frame" (Canvas 2D).

### 2.3 paper-lantern (Paper-cut Lightbox), più papercut-red e paper-popup
- **(a) Figure** "optional": sagome articolate, foglio del corpo + fogli degli arti ancorati al giunto, **solo rotazione**, niente squash né bending. Il movimento è "like paper on a stick".
- **(a) papercut-red**: pezzi testa/torso/arti superiori e inferiori su rivetti (collo, spalle, gomiti, anche, ginocchia, mascelle) a **12 fps a scatti**, "pop" 1.15× per uno step. Contorno interno inciso per separare rosso su rosso. Di profilo il braccio alzato vicino attraversa il volto.
- **(a) paper-popup**: attori di 3–5 cm come card piatte ridisegnate per **posa quantizzata** (fase di camminata, braccia, occhi, bocca, sguardo). La fase di camminata segue la distanza percorsa, così i piedi non scivolano. Ridisegnare solo al cambio posa. Bordo bianco con spessore di cartone ottenuto per dilatazione.
- **(b) Stack di strati**: cavità 0.56 × 0.33 × 0.16 m, strati da z −0.14 a 0, fov circa 26°. La scala di valori dietro chiaro/freddo → davanti quasi nero *è* la profondità.
- **(b) Retroilluminazione**: `emissive += albedo×lightCol×trans×lit×falloff×(base+cloud)`, `trans` da ~0.9 (lontano) a ~0.05 (davanti). Ombre morbide VSM da uno spot dall'alto, "never turn it off". Bordo di luce caldo in alto e banda scura in basso su ogni foglio.
- **(b) Luce e grade**: luce calda solo in punti (`#ffc46a`), bloom 0.3 con soglia 1.15. Nella shot di esempio: DOF focus 0.51, aper 10, maxCoc 10. Flicker `1+.06·sin(7.3t)·sin(3.1t)`. Micro-drift a mano 0.6 mm. Lo stato del grade va resettato ogni frame, altrimenti compaiono pop tra i worker.
- **(c) Costo**: "About 40 s for 1 530 frames with 2 workers on an M-series Mac". Nel pitfall: "Headless Chrome must run with GPU flags; **SwiftShader is ~6× slower**".

### 2.4 visual-investigation
- **(a) Figure**: nessuna. Le persone sono **punti** contati (i morti come anelli rossi aperti), mai uno spettacolo della catastrofe.
- **(b) Palette**: fondo `#0B0C0E`, pannelli `#141619`, linee `#2E3238`, testo `#ECEAE4`, incerto `#4A4F57`, **un solo accento rosso `#FF4A2E` che "only ever points"**, carta `#E4E0D4` con inchiostro `#1D1D1B`.
- **(b) Grade unico**: footage `grayscale(1) contrast(1.22) brightness(0.94)`, carta `contrast(1.05) brightness(0.86)`. Grana: 6 tile gaussiane 256², overlay, α 0.22 su foto e 0.10 su carta, mai su testo e linee.
- **(b) Mosse**: freeze + flash bianco + cerchio rosso 2.5 px disegnato in senso orario in 0.5 s, loupe 2× sugli stessi pixel sorgente. Pianta schematica con cono di vista "inferred". Colonne noto/irrisolto. Incertezza disegnata (`≈`, tratteggio). Highlight rosso in multiply α 0.6.
- **(c) Costo**: 1800 frame con 5 worker (Canvas 2D); nessun tempo dichiarato.

### 2.5 archive-lighttable
- **(a) Figure**: dentro le foto d'archivio, con **soggetti verticali tagliati in strati** e fill dietro. Una sola depth map per foto con persone le "tears apart".
- **(b) Tavolo luminoso** ≈ 0.97 bianco freddo (spento ≈ 0.04). Negativi su vetro: `T = 0.035 + 0.9·(1−pos)^1.25`. La carta retroilluminata scalda i bordi.
- **(b) Loupe**: ingrandimento ≈ 2.5×, pincushion k ≈ 0.16 al bordo con frange RGB, atterraggio con scala 1.35× e ombra. Usare `textureGrad` nei rami dello shader, altrimenti escono cuciture tratteggiate.
- **(b) Colori**: tavolo `#F7F9FB`, inchiostro `#15171A`, segnale `#FF5A1F`, placche didascalia rgba(14,15,17,0.74). "No sepia, no halftone": l'età sta negli oggetti, non nel grade. Interno lente ≤ 1.5 px schermo per px di scan.
- **(c) Costo**: "the picture renders in about 40 s with 4 workers" (Apple silicon); l'intera build circa 4 minuti.

### 2.6 tilt-shift
- **(a) Figure**: persone come **capsule colorate da 0.5 m** (figurini da plastico). Gli attori in primo piano sono corpi organici con materiale "soft sheen", ingranditi **del 20–30%** per leggersi. Le anatre della demo sono torniti (lathe) con `MeshPhysicalMaterial` sheen 1, sheenRoughness 0.55.
- **(a) Recitazione**: squash di anticipazione 0.28 s → stretch → squash all'atterraggio → assestamento, con un tentativo fallito prima del successo.
- **(b) DOF a banda**: CoC px = `mix(aper·(1/focus−1/z), sign(dy)·amp·(max(0,|dy|−w)/0.5)^1.2, mix)`, clamp ~30 px. Demo: w 0.055 (0.035 nel primo piano), amp 30, mix 0.55–0.7, aper 5000–9000, **128 tap a spirale** dopo render 2×.
- **(b) Luce**: sole duro con shadow map 4096 adattata a ogni shot, hemisphere ~0.6, azimut del sole "barato" per shot. Ombre blu pulite, mai grigie.
- **(b) Camera**: oblique a 45–55° di pitch, 110–200 m, FOV verticale 27–30°. Primo piano: camera a ~1.7 m, 6–8 m di distanza, pitch ~12°, FOV 17°, near 0.08 m.
- **(b) Dettaglio da plastico**: campate di facciata 1.6–3 m, sporco in world space, AO ovunque. Stutter del time-lapse a 8 Hz (3 frame a 24 fps) con camera sempre fluida.
- **(c) Costo**: 912 frame in "~60–80 s on an M-series GPU with 3 workers". Il cap delle istanze fa sparire attori senza errori.

### 2.7 map-explainer
- **(a) Figure**: nessuna.
- **(b) Ombre**: **cotte** marciando verso il sole sulla griglia d'altezza, con penombra crescente con la distanza dall'occlusore. Motivo dichiarato: "shadow maps shimmer". Sole a ~20°, hemisphere debole.
- **(b) Strato dati**: ribbon additivi non tone-mappati, così solo loro fanno bloom. Larghezza = max(reale, minimo in px), mai sotto ~2 px. Linee su sfondo chiaro "casing" scuro + glow. I ribbon sono double-sided e perdono facce se il vettore laterale si capovolge.
- **(b) DOF**: apertura proporzionale alla distanza, SSAA 2×. Distanza camera interpolata in log, chiavi cubiche monotone, mai un arresto netto.
- **(b) Sezione**: muro con profilo, esagerazione dichiarata (×100–200 sull'acqua) e isolinee ogni 25 m.
- **(c) Costo**: "about 1–1.5 min of rendering with 2 workers".

### 2.8 Note trasversali della libreria
- **TECHNIQUE §9**: three.js r170 headless WebGL2 "on the GPU". DOF fisico + GTAO da `core/three/post.js` (presente in locale; pensato per camera prospettica), render a 2× poi scalato.
- **TECHNIQUE §10**: per la pantomima basta un rig 2.5D (torso, testa, arti risolti per frame). Ordine della spalla: **abduzione poi flessione**, altrimenti le braccia alzate si incrociano a X. La spalla sale e avanza quando il braccio si alza. Non disegnare il contorno del braccio dove si sovrappone al torso ("puppet seam").
- **DIRECTOR §9**: le pose si fondono con keyframe ed easing, mai `if` che scambia pose. Gli oggetti tenuti stanno tra i palmi. Le azioni chiave si controllano a passi di 0.2 s.
- **`core/render/browser.mjs`**: `LEMO_ANGLE=swiftshader` è previsto per le VM senza GPU, con l'avviso "3D/CRT demos will be slow".

## 3. Tecnica → dove usarla nelle 5 varianti
A = Retro PS2 low-poly textured · B = Silent Figures, liscio avorio senza volto · C = Graphic novel cel + outline · D = 2.5D cut-out articolato in set 3D · E = Crime Trace mix custom

| Tecnica (fonte) | A | B | C | D | E |
|---|---|---|---|---|---|
| Toon 2–3 bande + ombra fredda (0.6,0.55,0.75), softness 0.02 (npr) | – | 2 bande morbide | **sì** | sui set | sì (personaggi) |
| Rim (rim 0.4) + spec 0 sulla pelle (npr) | – | rim leggero | **sì** | – | sì |
| Scafo invertito 2–6 mm / 1.75 m + normali smussate (npr) | – | – | **sì** | bordo carta | sì (sottile) |
| Pass bordi depth/normal per pieghe e intersezioni (al posto di Line Art) | – | – | sì | – | sì |
| View transform Standard ↔ `NoToneMapping` (npr) | sì | – | **sì** | sì | – |
| Neutral tone mapping + GTAO (lowpoly, rendering) | – | **sì** | – | – | sì |
| Flat shading senza texture, jitter ±4% (lowpoly) | parziale | – | – | – | prop di fondo |
| 3 toni per faccia, ombre verso l'umbra (iso-people) | – | – | sì | **sì** | – |
| Figure senza volto viste di spalle, 1.6–1.8 m (iso-people) | – | **sì** | – | sì | sì (comparse) |
| Gerarchia DEF/root, `.L/.R`, ≤ 4 influenze, A-pose 30–45° (rigging) | **sì** | **sì** | **sì** | – | **sì** |
| Pre-bend gomito/ginocchio + CCDIKSolver, pin del piede (rigging/anim) | sì | sì | sì | – | sì |
| Stress pose 70/130/120/100+130/45+70° (rigging) | sì | sì | sì | sì (angoli rivetti) | sì |
| Spalla: abduzione → flessione, spalla che sale (TECHNIQUE §10) | sì | sì | sì | **sì** | sì |
| Rivetti, sola rotazione, 12 fps a scatti (papercut-red) | – | – | – | **sì** | – |
| Posa quantizzata, fase di camminata = distanza (paper-popup) | – | – | – | **sì** | – |
| Loop check: pop 0.5°/1 mm, kink/dip (anim) | sì | sì | sì | sì | **sì** |
| Retarget con delta di rotazione world, bone map Mixamo/BVH (anim) | sì | sì | sì | – | sì |
| Griglia kit 0.5 m, muri 3–4 m, porte 1×2.2 m, pivot corner (env) | **sì** | sì | sì | sì | **sì** |
| Trim sheet 2048 + texel 512 px/m, margini 8 px (opt/uv) | **sì** | – | – | – | sì |
| Budget web 10–30k tris, LOD 0.5/0.25/0.125 (opt) | **sì** | sì | sì | – | sì |
| QA: z-fight 1 mm, offset ≥ 2–5 mm, decal 2 mm, floating 2 mm (qa) | sì | sì | sì | sì | **sì** |
| Mood horror: sorgente singola che sfarfalla, nebbia radente, sat 0.55; caldo 2000–3000 K / freddo 7000–9000 K | sì | sì | sì | – | **sì** |
| FogExp2 densità ≈ 1.978/V (time-of-day) | sì | sì | – | – | sì |
| Retroilluminazione strati + ombre VSM + scala di valori (paper-lantern) | – | – | – | **sì** | finestre/porte |
| Accento unico che indica + grade grigio + grana 0.22/0.10 (visual-inv.) | – | – | sì | – | **sì** (dossier) |
| Freeze + cerchio rosso + loupe 2× (visual-inv., lighttable) | – | – | sì | – | **sì** |
| Tavolo luminoso + loupe 2.5× con pincushion (lighttable) | – | – | – | – | **sì** (scrivania) |
| DOF a banda tilt-shift, 128 tap, clamp 30 px | – | – | – | sì | stabilire la location |
| Ombre cotte al posto delle shadow map (map-explainer) | sì | sì | – | – | sì (corridoi statici) |
| Camera ortografica, distanza ≥ 3× frustum (lowpoly) | – | – | – | sì | mappe della location |
| Export GLB, 4 influenze, no leaf, ACTIONS, meshopt + WebP q85 | sì | sì | sì | sì | sì |

**Nota costi SwiftShader**: tutti i tempi citati sopra sono misurati su GPU Apple. Lemo dichiara SwiftShader "~6× slower". Le voci più a rischio sono SSAA 2×, GTAO, i 128 tap del DOF e la shadow map 4096; per questo vanno preferite ombre cotte e grade a basso costo.
