# ENGINEERING_SOURCES — "Come funziona una locomotiva a vapore?"

Reference sheet for a three.js cutaway of an ORIGINAL locomotive whose proportions
and mechanism follow one documented historical class. No characters; mechanical only.

Compiled 2026-11-29.

## 0. How to read this file (method and limits)

- **VERIFIED** = the figure appeared, attributed to the cited URL, in web-search
  excerpts gathered for this file. Where two sources gave the same figure, both are listed.
- **ESTIMATED** = not found in a source. The note says how the value was derived.
- **CONFLICT** = sources disagree. The value to model is stated.
- **Limitation:** in this session, direct page fetches of `it.wikipedia.org` and
  `en.wikipedia.org` were blocked by the network policy, so the figures were taken from
  search-engine excerpts of those pages and of other sites, not from reading the pages
  in full. Before final lock, open the two Wikipedia pages and the loco-info page below
  once and check the numbers marked VERIFIED. For a narrated explainer the margin of
  error is small, but this check is still worth doing.

Key pages (all on the reference class):
- it.wikipedia — Locomotiva FS 740: https://it.wikipedia.org/wiki/Locomotiva_FS_740
- en.wikipedia — FS Class 740: https://en.wikipedia.org/wiki/FS_Class_740
- Wikidata Q1389695: https://www.wikidata.org/wiki/Q1389695
- loco-info.com (data sheet): https://loco-info.com/view.aspx?id=12593
- Museo Ferroviario Piemontese, 740.282: http://www.museoferroviariopiemontese.it/locomotiva-a-vapore-per-servizio-misto-740-282/?lang=en
- Adriavapore, 740.409: https://www.adriavapore.it/740-409/
- Märklinfan Club Italia, Gr.740: https://www.marklinfan.com/f/topic.asp?TOPIC_ID=334
- ildeposito.net, Gruppo 740: https://www.ildeposito.net/documenti/gruppo740.htm
- Automoto.it, "Come funziona una locomotiva a vapore? Tutti i segreti della 740": https://www.automoto.it/news/come-funziona-una-locomotiva-a-vapore-tutti-i-segreti-della-740-la-piu-famosa-d-italia-video.html
- steamlocomotive.com Locobase (Italy 2-8-0): https://www.steamlocomotive.com/locobase.php?id=3678

---

## 1. Chosen class: FS Gruppo 740 (1-4-0 / 2-8-0 "Consolidation", 1'D h2)

**Why not the Gruppo 640 (2-6-0)?** It was the first choice, but **the 640 has two INSIDE
cylinders** (540 × 700 mm, between the frames). The brief asks for outside cylinders, so
it does not fit.
Sources: https://it.wikipedia.org/wiki/Locomotiva_FS_640 ; forum ferramatori.it
http://www.ferramatori.it/forum/viewtopic.php?f=69&t=1674 ("due cilindri gemelli interni").
The Gruppo 625 (2-6-0) is also inside-cylinder: https://en.wikipedia.org/wiki/FS_Class_625

**Why the 740:**
- It meets every point in the brief: **2 outside cylinders**, simple expansion, **superheated
  (Schmidt)**, **Walschaerts valve gear**, fire-tube locomotive boiler, conventional rigid
  main frame, separate tender. Sources: en.wiki, Adriavapore 740.409, Museo Ferroviario
  Piemontese, ferrovia-lucca-aulla.com (https://www.ferrovia-lucca-aulla.com/i-treni.html).
- It is the **most numerous FS steam class (470 built, 1911–1923)** and many examples are
  preserved: "forty-nine Class 740 locomotives have survived into preservation" (en.wiki).
  That makes it the best-documented Italian candidate.
- Italian viewers know it as "la Locomotiva d'Italia" (Automoto.it), which suits an Italian video.
- Being a 2-8-0 adds one more coupled axle than a Mogul. That is good for the explainer,
  because the coupling rods visibly transmit the drive to several wheels.
- Caveat 1: some 740s ran with **Caprotti** valve gear (740.324 was the first, in 1921) and
  went back to Walschaerts in 1955 (en.wiki). **Model the standard Walschaerts version.**
- Caveat 2: the leading axle is in a **"carrello italiano"** (Italian bogie), a truck that
  combines the leading carrying axle with the first coupled axle (it.wiki: "rodiggio 1-4-0
  con carrello italiano"). In the animation it can be shown as a simple leading axle
  (see §4).

---

## 2. Key dimensions

| Item | Value | Metres for modelling | Status / source |
|---|---|---|---|
| Wheel arrangement | Whyte **2-8-0**; FS **1-4-0**; UIC **1'D h2** (h = superheated, 2 cyl.) | — | VERIFIED: https://it.wikipedia.org/wiki/Locomotiva_FS_740 ; https://en.wikipedia.org/wiki/FS_Class_740 |
| Driving (coupled) wheel diameter | **1370 mm** (4 coupled axles) | D = 1.370, r_w = 0.685 | VERIFIED: en.wiki; treniebinari.it https://www.treniebinari.it/treniebinari/locomotive-a-vapore/locomotiva-a-vapore-gruppo-740.html |
| Leading wheel diameter | **860 mm** | 0.860 | VERIFIED: en.wiki; leferrovie.it (741 sheet) http://www.leferrovie.it/leferrovie/wiki/doku.php?id=schede_tecniche%3Avapore%3Alocomotive%3A740 |
| Cylinders | **2, outside**, simple expansion | — | VERIFIED: en.wiki; Adriavapore; Museo Ferroviario Piemontese |
| Bore × stroke | **540 × 700 mm** | bore 0.540, stroke 0.700 | VERIFIED: Wikidata Q1389695; Locobase https://www.steamlocomotive.com/locobase.php?id=3678 ; Märklinfan |
| Crank radius | **350 mm** (= stroke/2) | r = 0.350 | Derived from the verified stroke |
| Main (connecting) rod length | **≈ 2.6 m** (L/r ≈ 7.4; plausible range 2.3–3.0 m) | L = 2.60 | **ESTIMATED.** No 740 drawing figure found. Long rods (high L/r) are characteristic of locomotives (forum, anecdotal: https://cs.trains.com/trn/f/111/t/259520.aspx). The geometric relations L/r and max obliquity = asin(r/L) are standard: https://www.firgelliauto.com/blogs/mechanisms/steam-engine-form . The 5–7 ratio in the brief is on the short side for main-line engines, and 7–8 looks right in side views, but this is not sourced. Max rod angle at L = 2.6 m: asin(0.35/2.6) = 7.7°. |
| Which axle the main rod drives | **3rd coupled axle** (counting from the front) | — | **ESTIMATED.** This is usual 2-8-0 practice. No 740-specific excerpt confirmed it, so check against a side photo (Wikimedia Commons). |
| Coupled wheelbase (1st–4th coupled axle) | **4.700 m** | 4.70; spacing ≈ 1.567 each | VERIFIED total (it.wiki excerpt: "interperno 4.700"); **equal spacing ESTIMATED** |
| Boiler pressure | **12 kg/cm²** (= 1.177 MPa ≈ 11.8 bar; often written "12 bar" or "12 atm") | — | VERIFIED: Wikidata; ildeposito.net; Museo Ferroviario Piemontese. The Schmidt superheater allowed pressure to be lowered from 14 to 12 atm compared with the saturated 730 (excerpt, Adriavapore/ale883 https://www.ale883.it/2018/02/07/740-130/) |
| Grate area | **2.80 m²** | e.g. ~2.3 m long × 1.2 m wide (shape ESTIMATED) | VERIFIED: en.wiki; Locobase; Märklinfan |
| Small fire tubes ("tubi bollitori") | **135** | Ø ~0.050 m each (**ESTIMATED**, typical 47/52 mm) | Count VERIFIED: Automoto.it ("135 tubi piccoli e 21 grandi") |
| Large flue tubes (superheater) | **21** | Ø ~0.130 m each (**ESTIMATED**, typical 125/133 mm Schmidt flue) | Count VERIFIED: Automoto.it |
| Tube length between tube plates | ~4.5–5.0 m | 4.8 | **ESTIMATED** (from 18.075 m overall length and usual proportions) |
| Boiler barrel outside Ø / axis height above rail | ~1.6 m / ~2.7 m | 1.6 / 2.7 | **ESTIMATED** (eyeballed proportion, wheel 1.37 m; check against a side photo) |
| Heating surfaces | firebox 10.7 m²; tubes 141.9 m²; evaporative 152.6 m²; superheater 53.3 m² (3-axle-tender series) or 43.3 m² (bogie-tender series) | — | VERIFIED: loco-info.com https://loco-info.com/view.aspx?id=12593 . **CONFLICT:** another excerpt gives 176.04 m² total and 41.23 m² superheater (probably the 940 tank engine). Not needed for modelling. |
| Superheater type | **Schmidt** (elements in the large flues, header in the smokebox) | — | VERIFIED: Adriavapore 740.409; Automoto.it |
| Valve gear | **Walschaerts**, outside (some units Caprotti 1921–1955) | — | VERIFIED: en.wiki; Adriavapore; Museo Ferroviario Piemontese |
| Valves | **Piston valves** ("distributori cilindrici"), probably inside admission | — | **ESTIMATED / standard practice:** superheated locomotives normally use piston valves, because slide valves are hard to lubricate in superheated steam (https://en.wikipedia.org/wiki/Piston_valve_(steam_engine)). No 740-specific statement found. |
| Regulator | In the **steam dome**, "valvola Zara" type, worked from the cab | — | VERIFIED (Automoto.it: the steam collects in the dome and the driver regulates it with the Zara valve); dome/regulator function: https://it.wikipedia.org/wiki/Componenti_di_una_locomotiva_a_vapore |
| Length over buffers (loco + tender) | **18.075 m** (3-axle tender) / **19.885 m** (bogie tender) | 18.075 | VERIFIED: it.wiki excerpt |
| Mass in service (loco) | **66.5 t**; adhesive **56 t** (class); 50.4 t (740.282) | — | VERIFIED: it.wiki; Museo Ferroviario Piemontese. **CONFLICT** on adhesive mass (individual engines differ) |
| Axle load | ~14 t | — | VERIFIED (it.wiki excerpt) |
| Max speed / power | **65 km/h**; **980 CV at 45 km/h** | — | VERIFIED: en.wiki/Wikiwand; Adriavapore |
| Tractive effort | 14 700 kgf | — | VERIFIED: Wikiwand mirror of en.wiki |
| Tender | **3-axle, 12 m³ water + 6 t coal** (first engines up to 740.294), or **two-bogie, 22 m³ water + 6 t coal** (later engines) | use the 3-axle tender (simpler, shorter) | VERIFIED: it.wiki excerpt; Museo Ferroviario Piemontese (bogie tender on 740.282) |

### 2.1 Speed ↔ wheel rotation (v = ω·r, r_w = 0.685 m)

ω = v / 0.685 rad/s; revolutions per second n = ω / 2π; exhaust beats per second = 4·n.

| v (km/h) | v (m/s) | ω (rad/s) | n (rev/s) | rpm | beats/s |
|---|---|---|---|---|---|
| 10 | 2.78 | 4.06 | 0.645 | 38.7 | 2.6 |
| 20 | 5.56 | 8.11 | 1.29 | 77.4 | 5.2 |
| 45 | 12.50 | 18.25 | 2.90 | 174 | 11.6 |
| 65 (max) | 18.06 | 26.36 | 4.20 | 252 | 16.8 |

Distance per wheel revolution = π·D = 4.304 m. Exhaust beats are 1.076 m of track apart.
For the camera: real-time running at 10–20 km/h gives a readable 2.5–5 beats per second.
For close-ups, slow the clock down; never change the 4-beats-per-revolution ratio.

The leading wheel (r = 0.43 m) turns faster: ω_lead = v / 0.43 (1.593 × ω_driver). It is
NOT coupled. The tender wheels likewise turn at v / r_tender (tender wheel Ø ESTIMATED
about 1.0 m).

---

## 3. Energy path, step by step (what to animate)

### 3.1 Combustion: focolare and griglia
1. Coal burns on the **grate (griglia)** inside the **firebox (focolare)**. The firebox
   sits at the rear of the boiler, in front of the cab.
2. **Primary air** comes from below, up through the grate. It enters the **ashpan
   (ceneraio)**, regulated by **dampers (serrande)**. **Secondary air** enters over the fire
   through the **firehole door (portello del focolare)**. A refractory **brick arch (volta)**
   at the front of the firebox, under the tubes, forces flames and gases back over the
   fire, which helps burn the volatile matter and keeps cold air off the tube plate.
   Source: https://en.wikipedia.org/wiki/Firebox_(steam_engine)
3. The firebox is a double-walled box: the inner firebox is **surrounded by water**
   (water legs and crown), held by stays. It is the hottest heating surface (10.7 m² on
   the 740, loco-info).

### 3.2 Heat transfer: tubi di fumo, never mixing
4. The hot gases leave the firebox through the **tube plate** and run forward through the
   **fire tubes (tubi bollitori / tubi di fumo)**: 135 small tubes and 21 large flues on
   the 740. They reach the **smokebox (camera a fumo)** at the front.
5. **Water surrounds the tubes.** The gases travel *inside* the tubes and the water stays
   *outside* them, in the barrel. **Gas and water never mix.** That is the defining feature
   of a fire-tube (locomotive-type) boiler.
   Source: https://en.wikipedia.org/wiki/Smokebox ("Smoke and hot gases pass from the
   firebox through tubes where they pass heat to the surrounding water in the boiler").
6. Steam bubbles rise and collect in the **steam space** above the water line, and highest
   of all in the **dome (duomo)**, which keeps the steam intake away from water splashes.
   Source: https://it.wikipedia.org/wiki/Componenti_di_una_locomotiva_a_vapore
   (the dome collects the steam and sends it to the engine through the regulator).

### 3.3 Steam path: regolatore, superheater, cylinders
7. **Regulator (regolatore)**: a valve **inside the dome** on the 740 (Zara-type valve,
   Automoto.it), worked by the driver from the cab through a rod running along the
   boiler. It controls how much steam goes to the cylinders. Source: it.wiki Componenti.
8. **Dry pipe (tubo del vapore / tubo di presa)**: from the regulator it runs forward inside
   the steam space to the smokebox.
9. **Superheater (surriscaldatore Schmidt)**: in the smokebox, saturated steam enters the
   **header (collettore), saturated side**. It then runs back and forth through the
   **elements**, which are U-shaped pipes inside the 21 large flues where the hot gases
   flow. It returns to the **superheated side** of the header, hotter and dry.
   Source: https://en.wikipedia.org/wiki/Smokebox (header in smokebox; an element is a
   pipe running twice through an enlarged smoke tube). Automoto.it gives about 350 °C
   after superheating (single source, treat as approximate). Saturated steam at 12 kg/cm²
   is about 188 °C (steam tables, physics).
10. **Steam pipes (tubi di adduzione)** run from the header down to the **valve chest
    (camera del distributore)** on top of each outside cylinder.
    Source: it.wiki Componenti (the smokebox contains the steam supply pipes to the
    cylinders and the front end of the superheater).

### 3.4 Cylinder and valve: double-acting
11. The **piston valve (distributore cilindrico)** is two piston heads on one spindle in a
    small cylinder (the valve chest) above the main cylinder. In the usual **inside-
    admission** type, live steam enters **between** the two valve heads, and exhaust leaves
    from the **ends** of the valve chest.
    Source: https://en.wikipedia.org/wiki/Piston_valve_(steam_engine)
12. **Double-acting cylinder:** the valve admits steam to one side of the piston while the
    other side exhausts, then reverses. **Each side of the piston is pushed once per
    revolution, and each cylinder exhausts twice per revolution.**
    Source: https://en.wikipedia.org/wiki/Slide_valve ;
    https://en.wikipedia.org/wiki/Cylinder_(locomotive)
13. The steam does not stay at full pressure for the whole stroke. The valve closes
    ("**cutoff**", "fine ammissione") partway, and the steam then **expands**. Before the
    end of the stroke the valve opens to **exhaust** ("scarico").

### 3.5 Walschaerts valve gear (distribuzione Walschaerts / Heusinger)
The valve's motion is the **sum of two motions**
(Source: https://en.wikipedia.org/wiki/Walschaerts_valve_gear ;
Italian: https://it.wikipedia.org/wiki/Distribuzione_Walschaerts):

- **Motion 1, from the crosshead ("lap and lead")**: the **crosshead arm (braccio della
  testa a croce / drop link)** drives the **union link (biella di collegamento)**. The union
  link moves the **bottom of the combination lever (leva di combinazione / asta di
  precessione)**. This motion is in phase with the piston and gives the valve its
  **lap + lead** at each dead centre. Design rule: when the crosshead moves half the stroke
  (r = 0.35 m), the valve rod moves **lap + lead**.
- **Motion 2, from the eccentric crank ("direction and amplitude")**: an **eccentric
  crank (manovella di ritorno / controbraccio)** fixed to the main crankpin turns about
  **90° out of phase** with the main crank. It drives the **eccentric rod (biella della
  manovella eccentrica)**, which rocks the **expansion link (glifo)** about its fixed
  central pivot. The **die block** of the **radius rod (biella del corsoio / radius bar)**
  slides in the curved slot of the link. The radius rod carries this motion to the
  combination lever.
  - For **inside admission** (assumed here) the radius rod connects to the combination
    lever **above** the valve spindle and the eccentric crank **trails** the main crank.
    For outside admission the radius rod connects below and the eccentric crank leads.
    (Wikipedia, Walschaerts valve gear.)
- **Reversing and cutoff:** the driver's **reversing gear (asta di comando
  dell'inversione / reverser)** moves the **lifting link (bielletta di sollevamento)**. That
  raises or lowers the radius rod's die block in the expansion link:
  - die block at the **top** of the link: full gear in one direction;
  - die block at the **centre**: mid gear, the valve gets only lap + lead, no useful work;
  - die block at the **bottom**: full gear in reverse.
  Moving toward the centre shortens the cutoff. The slot is an arc whose radius equals the
  radius-rod length, so moving the block at dead centre does not shift the valve.
  (Wikipedia, Walschaerts valve gear.)

Numbers for the gear (all **ESTIMATED**, typical of 1910s superheated practice; no 740
data found):
- valve travel at full gear ≈ 150 mm (amplitude ±0.075 m);
- steam lap ≈ 32 mm, lead ≈ 5 mm, so lap + lead ≈ 0.037 m;
- combination-lever ratio ≈ (lap + lead) / r = 0.037 / 0.350 ≈ 0.106;
- eccentric-crank radius ≈ 0.12–0.15 m (it only needs to swing the link convincingly);
- maximum full-gear cutoff ≈ 75–80 % of the stroke.

Simple kinematic model for the animation (θ = main crank angle, 0 = front dead centre):
```
x_piston(θ) = r·cosθ + sqrt(L² − r²·sin²θ)          // exact slider-crank
y_valve(θ)  ≈ k·(x_cross − x_mid) + g·e·sin(θ + 180°)   // inside admission
   k = 0.106 (combination lever), e = eccentric amplitude at link (~0.07 m)
   g = gear setting in [−1, +1] (die block position: +1 fwd full, 0 mid, −1 rev)
```
Here y = 0 is the valve centred (ports covered by lap). The sign convention must be
checked visually: in forward gear the port toward which the piston is moving must open to
exhaust, and the port behind the piston must open to steam just before dead centre (the
lead).

### 3.6 Exhaust and draught: scappamento, camino
14. Exhaust steam from both cylinders goes to the **blastpipe (scappamento / ugello di
    scarico)** in the bottom of the smokebox, pointing up into the **chimney (camino /
    fumaiolo)**. The jet drags smokebox gases with it. That vacuum pulls hot gases through
    the tubes and **draws air through the fire**, so **the harder the engine works, the
    harder the fire burns** (self-regulating draught). Each exhaust pulse is a "chuff".
    Sources: https://en.wikipedia.org/wiki/Steam_locomotive_exhaust_system ;
    https://en.wikipedia.org/wiki/Smokebox
15. **4 exhaust beats per wheel revolution** for a 2-cylinder engine: 2 per cylinder
    (double-acting) × 2 cylinders, evenly spaced because of the 90° quartering.
    Sources: https://en.wikipedia.org/wiki/Cylinder_(locomotive) ;
    https://trains.com/?p=39527 ; https://www.trains.com/?p=194527

### 3.7 Mechanical drive: testa a croce, bielle
16. The **piston (stantuffo / pistone)** pushes the **piston rod (asta dello stantuffo)**
    out through a gland (**premistoppa**) in the rear cylinder cover.
17. The **crosshead (testa a croce)** slides between the **slide bars (guide / glissiere
    della testa a croce)**. It takes the side thrust from the inclined main rod, so the
    piston rod moves only in a straight line.
18. The **main rod (biella motrice)** joins the crosshead pin to the **crankpin (bottone di
    manovella)** on the **main driving wheel (ruota motrice, 3rd coupled axle, ESTIMATED)**:
    reciprocating motion becomes rotation.
19. The **coupling rods (bielle di accoppiamento)** join the crankpins of all 4 coupled
    wheels on each side. All crankpins on one side are at the **same angle and the same
    radius** (0.35 m), so the coupling rod stays **parallel to the rail** and **translates in
    a circle without rotating**. The rods are jointed (articulated) between axles in reality.
20. **Quartering:** the right-hand and left-hand cranks are set **90° apart**. When one
    side is at dead centre (piston at the end of its stroke, no turning torque), the other
    side is at mid-stroke with maximum leverage, **so the engine can always start from any
    position**. Sources: https://www.trains.com/?p=194527 ;
    https://cs.trains.com/mrr/f/88/t/30609.aspx
    - Which side leads (right or left) varied by railway. **ESTIMATED: right-hand crank
      leads by 90°** in forward motion. Pick one and keep it consistent.
21. **Balance weights (contrappesi)** in the driving wheels, opposite the crankpins, offset
    the rotating masses (and part of the reciprocating masses). Worth modelling: they are
    very visible.
22. **Sandbox (sabbiera)** on top of the boiler: a valve lets sand run down pipes in front
    of the driving wheels to improve adhesion. Source: it.wiki Componenti.

---

## 4. Simplifications

### Acceptable in an illustrative animation
- **Original design, 740 proportions:** use the dimensions above, simplify the detailing
  (rivets, pipework, injectors, brakes, lubricators, cab fittings) and leave out the FS
  number and livery.
- **One-piece coupling rod** per side, instead of jointed sections (motion is identical on
  straight track).
- **Leading axle as a plain truck/axle**, instead of the Italian bogie that also carries
  the first coupled axle. On straight track it does not move.
- **No suspension movement** (springs, equalising beams): wheels at fixed height.
- **Simplified Walschaerts gear** with the correct topology (eccentric crank → eccentric
  rod → expansion link → radius rod → combination lever ← union link ← crosshead) and
  approximate lengths. Valve movement from the simple harmonic formula in §3.5 instead
  of solving the full linkage, as long as the parts appear to stay connected.
- **Reduced tube count** in the cutaway (e.g. 30–40 small tubes plus 6 large flues with
  elements), described as "decine di tubi". Say "135 + 21" in narration if needed.
- **Colour-coded flows:** gas (orange → grey), water (blue), saturated steam (white),
  superheated steam (light/hotter tint), exhaust (grey-white puff).
- **Time scaling:** slow the clock for explanations, keeping all phase relations locked to
  the crank angle.
- **Cutaway:** remove one side's cladding, boiler shell and cylinder wall. A transparent
  boiler shell is fine.
- **Uniform fire glow**, without modelling combustion chemistry. Show the primary/secondary
  air arrows instead.
- **Steady-state water level**, no sloshing.
- **Tender** as a simple 3-axle box (coal + water) with a fixed drawbar.

### Wrong (do not do)
- Gas and water **mixing**, or flames inside the water space. In this boiler the hot gas
  stays inside the tubes.
- **Water-tube** representation (water inside the tubes). This is a fire-tube boiler.
- **Both sides in phase**, or 180° apart. They must be **90°** apart.
- **Single-acting cylinder** (steam on one side only), or **2 beats per revolution**. It is
  double-acting, with **4 beats per revolution**.
- Exhaust beats **not tied to the wheel angle** (e.g. a fixed-rate puff loop).
- **Coupling rods rotating** about their own centre, or crankpins at different angles on
  the same side. The rods must stay parallel to the rail.
- The **main rod driving every wheel**, or the **coupling rod attached to the crosshead**.
- **Leading wheels coupled**, or turning at the driver's rpm. They are smaller and free.
- The **piston rod moving at an angle**, or no crosshead/slide bars. Only the main rod
  swings.
- **Exhaust going anywhere but the blastpipe/chimney**, or the chimney shown as
  "smoke only". The chimney carries smoke *and* exhaust steam, and the steam jet makes
  the draught.
- **Superheater elements in the water space**. They are inside the large flues (gas side).
- **Regulator in the cab acting on the cylinders directly**. On the 740 it is in the dome;
  the cab only holds the handle.
- **Valve gear moving out of sync with the piston**: the valve's dead-centre positions must
  show lap + lead opening at each piston dead centre.
- **Wheels spinning faster or slower than the ground speed** (v = ω·r) while rolling.

---

## 5. Italian labels (etichette tecniche)

"Confirmed" = found in an Italian source excerpt; "usage" = standard Italian railway term
not confirmed in an excerpt here (safe, but check if it appears on screen).

| English | Italiano | Note / source |
|---|---|---|
| Boiler (barrel) | **caldaia** (corpo cilindrico) | confirmed: it.wiki Componenti; https://www.treccani.it/enciclopedia/caldaia_(Enciclopedia-Italiana)/ |
| Firebox | **focolare** (forno) | confirmed: it.wiki Locomotiva a vapore; Zanichelli https://online.scuola.zanichelli.it/pidatellameccanica-files/vol2/sintesi/VOL2_CAP23.pdf |
| Grate | **griglia** | confirmed: Märklinfan ("superficie griglia") |
| Ashpan | **ceneraio** | confirmed (locomobile context): http://www.trattoridepocapiacentini.it/vapore01-081002.html |
| Firehole door | **portello del focolare** | usage |
| Brick arch | **volta in mattoni refrattari** (voltino) | usage |
| Fire tubes | **tubi bollitori** / **tubi di fumo** (fascio tubiero) | confirmed: it.wiki Componenti ("fascio tubiero"); Automoto.it |
| Superheater flues | **tubi grossi** (tubi del surriscaldatore) | Automoto.it |
| Smokebox | **camera a fumo** | confirmed: it.wiki Componenti; https://stefanobenazzo.it/Apps/WebObjects/StefanoBenazzo.woa/wa/viewFile?id=2417&lang=ita |
| Steam dome | **duomo** (duomo del vapore) | confirmed: it.wiki Componenti; Automoto.it |
| Regulator / throttle | **regolatore** (valvola Zara on FS engines) | confirmed: it.wiki Componenti; Automoto.it |
| Superheater / header / elements | **surriscaldatore** / collettore / elementi | confirmed (surriscaldatore): Adriavapore; it.wiki Componenti |
| Steam pipe | **tubo di adduzione del vapore** | confirmed: it.wiki Componenti |
| Cylinder | **cilindro** (cilindri esterni) | confirmed: Adriavapore; it.wiki |
| Piston | **stantuffo** (pistone) | "stantuffo" is the classic railway term; "pistone" is understood |
| Piston rod | **asta dello stantuffo** | usage |
| Piston valve / valve chest | **distributore cilindrico** (cassetto cilindrico) / camera del distributore | usage; "distribuzione a stantuffo" appears in 640 descriptions (it.wiki 640) |
| Crosshead | **testa a croce** | confirmed: it.wiki Distribuzione Walschaerts / Wikiwand |
| Slide bars | **guide della testa a croce** (glissiere) | usage |
| Main (connecting) rod | **biella motrice** | usage (standard) |
| Coupling rod | **biella d'accoppiamento** | usage (standard) |
| Crankpin | **bottone di manovella** | usage |
| Driving wheel / coupled wheels | **ruota motrice** / **ruote accoppiate** | confirmed: treniebinari ("ruote motrici") |
| Leading wheel / Italian bogie | **ruota portante** / **carrello italiano** | confirmed: it.wiki 740 |
| Balance weight | **contrappeso** | usage |
| Walschaerts valve gear | **distribuzione Walschaerts** (o Heusinger) | confirmed: it.wiki; PoliTO https://digit.biblio.polito.it/1116/ |
| Expansion link | **glifo** (settore) | confirmed: it.wiki Distribuzione Walschaerts; PoliTO |
| Eccentric crank | **manovella eccentrica** (controbraccio) | confirmed: it.wiki Distribuzione Walschaerts |
| Eccentric rod | **biella della manovella eccentrica** | confirmed: it.wiki Distribuzione Walschaerts |
| Radius rod | **biella del corsoio** | confirmed: it.wiki Distribuzione Walschaerts |
| Combination lever | **asta (bielletta) di precessione** | confirmed: it.wiki Distribuzione Walschaerts. "Leva di anticipo" was NOT found; avoid it |
| Union link | **biella ausiliaria** (bielletta di collegamento) | it.wiki describes "una biella ausiliaria" from the crosshead |
| Lifting link / reverser | **bielletta di sollevamento** / **asta di comando dell'inversione di marcia** | confirmed: it.wiki Distribuzione Walschaerts |
| Valve spindle | **asta di comando del cassetto** | confirmed: it.wiki Distribuzione Walschaerts |
| Blastpipe | **scappamento** (ugello / cono di scarico) | "camera a fumo con lo scappamento": https://www.fmboschetto.it/lavori_studenti/LA_MACCHINA_A_VAPORE.pdf . "Ugello/cono di scarico" NOT confirmed. Note: one Italian source uses "scappamento" for the whole double-cone exhaust chimney (it.wiki Componenti), so label the nozzle "ugello dello scappamento" |
| Chimney | **camino** / **fumaiolo** | both in common use; "camino" in Zanichelli/it.wiki |
| Exhaust steam / draught | **vapore di scarico** / **tiraggio** | confirmed: tesi UniPD https://thesis.unipd.it/retrieve/6678bb16-146f-45bd-a41e-404ceecfbfdd/Gentile_Filippo.pdf |
| Sandbox | **sabbiera** (lanciasabbia = sand pipes) | confirmed: it.wiki Componenti |
| Tender | **tender** (carro scorta) | confirmed: it.wiki 740 ("tender a 3 assi", "tender a carrelli") |
| Cab | **cabina di guida** | usage |
| Frame | **telaio** | usage |
| Cutoff / admission / exhaust | **fine ammissione (grado di ammissione)** / **ammissione** / **scarico** | usage |
| Dead centre | **punto morto** | usage |
| Quartering | **calettamento delle manovelle a 90°** | usage |

---

## 6. Open items to verify (if time allows)
1. The main rod drives the 3rd coupled axle (check a side photo on Wikimedia Commons).
2. Main rod and coupling rod lengths, tube diameters, boiler diameter: there is no source
   for these. A general-arrangement drawing (Fondazione FS archives, Cornolò's monographs)
   would settle them.
3. The direction of crank lead (right or left) on FS engines.
4. Inside or outside admission of the 740 piston valves (this decides the eccentric-crank
   phase and where the radius rod connects).
5. Exact layout of the Italian bogie (combination of the leading axle with the 1st coupled
   axle).
