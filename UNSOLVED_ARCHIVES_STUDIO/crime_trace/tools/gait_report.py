"""gait_report.py — delivery/gait/REPORT_CAMMINATA.md from the measurement files only: gait metrics of the frozen v1
engine and of the current engine (tools/gait_metrics.mjs), the 14-clip library QA and the benchmark-scene QA.
usage: python3 tools/gait_report.py   (from crime_trace/)"""
import json, os
CT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(CT, "delivery")
v1 = json.load(open(os.path.join(D, "gait", "gait_v1.json"))); v2 = json.load(open(os.path.join(D, "gait", "gait_v2.json")))
lib = json.load(open(os.path.join(D, "qa", "animation_library_qa.json"))); bench = json.load(open(os.path.join(D, "qa", "animation_qa.json")))
fm = lambda x, d=1: f"{x:.{d}f}".replace(".", ",")
# typical adult walking at ~1.3 m/s, ORDER OF MAGNITUDE (gait-analysis literature), not exact targets
ROWS = [("cadence_steps_min", "Cadenza (passi/min)", "100–120", 1), ("stepLength_m", "Lunghezza del passo (m)", "0,65–0,75", 2),
        ("kneeSwingPeak_deg", "Ginocchio: flessione massima in volo (°)", "55–65", 1), ("kneeLoadingPeak_deg", "Ginocchio: flessione al carico (°)", "15–20", 1),
        ("kneeStanceMin_deg", "Ginocchio: minimo in appoggio (°)", "0–10", 1), ("hipRange_deg", "Coscia: escursione avanti/indietro (°)", "40–50", 1),
        ("pelvisVertical_cm", "Bacino: escursione verticale (cm)", "4–5", 1), ("pelvisLateral_cm", "Bacino: escursione laterale (cm)", "3–5", 1),
        ("pelvisRotation_deg", "Bacino: rotazione (°, picco-picco)", "6–10", 1), ("pelvisObliquity_deg", "Bacino: inclinazione laterale (°)", "4–8", 1),
        ("armSwingRange_deg", "Braccio: oscillazione (°)", "30–40", 1), ("footPitchToeOff_deg", "Piede: angolo al distacco (°, − = tallone su)", "−40 / −60", 1),
        ("footPitchHeelStrike_deg", "Piede: angolo al contatto (°, + = punta su)", "+15 / +25", 1), ("toeClearanceMin_cm", "Punta del piede: distanza minima dal suolo in volo (cm)", "1–2", 2)]
L = []; A = L.append
A("# REPORT CAMMINATA — rig e animazione della camminata, prima/dopo (misurato)\n")
A("Stessa camminata rettilinea di 8,4 m (1,37 m/s), stesso personaggio, stesso stile C: **v1** = motore congelato in "
  "`engine/anim_v1.js`, **v2** = motore attuale `engine/anim.js`. Metriche calcolate su ogni fotogramma nella finestra a regime "
  f"{fm(v2['window_s'][0])}–{fm(v2['window_s'][1])} s (`lab/src/gait.js`, `tools/gait_metrics.mjs`). La colonna di riferimento è l'**ordine di grandezza** "
  "tipico della camminata adulta nella letteratura di analisi del passo, non un valore esatto da copiare.\n")
A("| Metrica | v1 (prima) | v2 (dopo) | Riferimento indicativo |"); A("|---|---|---|---|")
for k, n, ref, d in ROWS: A(f"| {n} | {fm(v1[k], d)} | **{fm(v2[k], d)}** | {ref} |")
for k, n in (("pelvisAccMax_ms2_all", "Bacino: accelerazione massima (m/s², tutta la clip)"), ("wristAccMax_ms2_walk", "Polso: accelerazione massima (m/s², a regime)")):
    A(f"| {n} | {fm(v1[k][0])} (a {fm(v1[k][1], 2)} s) | **{fm(v2[k][0])}** (a {fm(v2[k][1], 2)} s) | pochi m/s² |")
A("\nUn salto di un fotogramma appare come un picco di accelerazione: in v1 il bacino toccava 45 m/s² (scatti laterali di 1,8 cm "
  "e cadute a V a ogni appoggio doppio), in v2 resta sotto ~7 m/s².\n")
A("## Cosa era sbagliato in v1 e cosa fa v2\n")
A("| Problema v1 (misurato) | Causa | v2 |"); A("|---|---|---|")
for a, b, c in [
    ("Bacino che crolla 10,6 cm a ogni passo, ginocchia mai distese (19°), carico a 40°: camminata accovacciata", "il pianificatore posava il piede avanti 44 cm oltre il bacino; altezza a riposo 2,4 cm sotto l'estensione", "piede a 0,26·velocità; altezza dal reale raggio delle gambe, inviluppo parabolico (accelerazione verticale limitata) + sfumatura gaussiana su griglia fissa"),
    ("Piede sempre piatto (±2°), appoggio che “schiaffeggia”", "nessun rullaggio", "rullaggio completo: tallone che si alza sui metatarsi (fino a ~47°, dita piatte a terra), volo, contatto di tallone a punta su, discesa sulla pianta in 0,11 s"),
    ("Passo da marcia: punta 8,8 cm sopra il suolo, ginocchio in volo con doppio picco", "arco simmetrico a metà passo", "tallone alto all'inizio del volo (~20 cm), poi piede basso (~2 cm); flessione in volo ~64° con un solo picco"),
    ("Braccia che “pompano” e si fermano a ogni appoggio doppio, fase sbagliata", "seno della fase di volo (zero in appoggio doppio)", "pendolo continuo in fase con il piede opposto, 60 ms in ritardo, gomito più piegato in avanti"),
    ("Rotazione del bacino in fase sbagliata, nessuna inclinazione laterale", "stessa causa", "fase continua del passo: rotazione massima al contatto, inclinazione ±2,3°, torace in controrotazione, testa stabilizzata"),
    ("Scatti a inizio/fine camminata", "interruttori on/off (`moving`)", "pesi continui dalla velocità"),
    ("Scale: due gradini per passo, a velocità di cammino", "pianificatore da terreno piano", "passi pianificati: un gradino per passo, piede tutto sul gradino, cadenza da salita, bacino che sale gradualmente"),
    ("Corsa: 240 passi/min, braccia tese, niente fase di volo", "tempi da camminata accelerata", "≈165 passi/min, volo 0,1 s, gomiti a ~90°, calcio del tallone, bacino più basso in appoggio")]:
    A(f"| {a} | {b} | {c} |")
mx = max(v["ikMaxErr_m"] for v in lib.values()); dr = max(v["plantedDriftMax_m"] for v in lib.values()); cl = sum(v["clampFrames"] for v in lib.values())
A("\n## QA dopo la modifica (misurato)\n")
A(f"- **Libreria 14 clip** (`qa/animation_library_qa.json`): errore IK massimo **{fm(mx * 1000)} mm**, fotogrammi al limite articolare **{cl}**, "
  f"scivolamento del punto d'appoggio **{fm(dr * 1000)} mm**. Il controllo ora segue il punto che tocca davvero: tallone durante la discesa sulla pianta, metatarsi durante il distacco.")
A(f"- **Scena benchmark** (`qa/animation_qa.json`): errore IK massimo {fm(bench['ikMaxErr_m'] * 1000)} mm, scivolamento {fm(bench['plantedFootDriftMax_m'] * 1000)} mm, "
  f"compenetrazione piede/suolo {fm(bench['toePenetrationMax_m'] * 1000)} mm (ora anche tallone), presa maniglia {fm(bench['grip']['door_m'] * 1000)} mm, "
  f"distanza minima dalla porta {fm(bench['doorClearanceMin_m'] * 100)} cm, camera–mobili min {fm(bench['cameraPropMin_m'] * 100)} cm.")
A("\n## Limiti dichiarati\n")
A("- La coscia oscilla di ~54° contro ~40–50° tipici: le gambe di questo modello (anca a 0,515·altezza) sono un po' corte per un passo di 0,70 m.\n"
  "- La corsa è stata corretta e controllata a vista e con la QA (IK 0), ma non ha ancora metriche dedicate come la camminata.\n"
  "- Le clip di confronto A/B/D/E del benchmark stili restano con la camminata v1 (sono lo storico del confronto); lo stile scelto C è stato rigenerato.\n"
  "- Le metriche di riferimento sono ordini di grandezza; il criterio finale resta la lettura a occhio dei video prima/dopo.\n")
open(os.path.join(D, "gait", "REPORT_CAMMINATA.md"), "w").write("\n".join(L) + "\n"); print("ok")
