# REPORT CAMMINATA — rig e animazione della camminata, prima/dopo (misurato)

Stessa camminata rettilinea di 8,4 m (1,37 m/s), stesso personaggio, stesso stile C: **v1** = motore congelato in `engine/anim_v1.js`, **v2** = motore attuale `engine/anim.js`. Metriche calcolate su ogni fotogramma nella finestra a regime 1,8–5,9 s (`lab/src/gait.js`, `tools/gait_metrics.mjs`). La colonna di riferimento è l'**ordine di grandezza** tipico della camminata adulta nella letteratura di analisi del passo, non un valore esatto da copiare.

| Metrica | v1 (prima) | v2 (dopo) | Riferimento indicativo |
|---|---|---|---|
| Cadenza (passi/min) | 117,1 | **117,1** | 100–120 |
| Lunghezza del passo (m) | 0,71 | **0,70** | 0,65–0,75 |
| Ginocchio: flessione massima in volo (°) | 60,1 | **64,2** | 55–65 |
| Ginocchio: flessione al carico (°) | 40,4 | **19,0** | 15–20 |
| Ginocchio: minimo in appoggio (°) | 19,2 | **11,2** | 0–10 |
| Coscia: escursione avanti/indietro (°) | 60,4 | **54,5** | 40–50 |
| Bacino: escursione verticale (cm) | 10,6 | **4,8** | 4–5 |
| Bacino: escursione laterale (cm) | 3,6 | **3,4** | 3–5 |
| Bacino: rotazione (°, picco-picco) | 6,9 | **7,1** | 6–10 |
| Bacino: inclinazione laterale (°) | 0,0 | **4,6** | 4–8 |
| Braccio: oscillazione (°) | 58,3 | **35,1** | 30–40 |
| Piede: angolo al distacco (°, − = tallone su) | -2,3 | **-47,0** | −40 / −60 |
| Piede: angolo al contatto (°, + = punta su) | 2,0 | **18,3** | +15 / +25 |
| Punta del piede: distanza minima dal suolo in volo (cm) | 8,75 | **1,98** | 1–2 |
| Bacino: accelerazione massima (m/s², tutta la clip) | 45,3 (a 1,10 s) | **7,1** (a 1,87 s) | pochi m/s² |
| Polso: accelerazione massima (m/s², a regime) | 68,6 (a 5,53 s) | **8,3** (a 3,37 s) | pochi m/s² |

Un salto di un fotogramma appare come un picco di accelerazione: in v1 il bacino toccava 45 m/s² (scatti laterali di 1,8 cm e cadute a V a ogni appoggio doppio), in v2 resta sotto ~7 m/s².

## Cosa era sbagliato in v1 e cosa fa v2

| Problema v1 (misurato) | Causa | v2 |
|---|---|---|
| Bacino che crolla 10,6 cm a ogni passo, ginocchia mai distese (19°), carico a 40°: camminata accovacciata | il pianificatore posava il piede avanti 44 cm oltre il bacino; altezza a riposo 2,4 cm sotto l'estensione | piede a 0,26·velocità; altezza dal reale raggio delle gambe, inviluppo parabolico (accelerazione verticale limitata) + sfumatura gaussiana su griglia fissa |
| Piede sempre piatto (±2°), appoggio che “schiaffeggia” | nessun rullaggio | rullaggio completo: tallone che si alza sui metatarsi (fino a ~47°, dita piatte a terra), volo, contatto di tallone a punta su, discesa sulla pianta in 0,11 s |
| Passo da marcia: punta 8,8 cm sopra il suolo, ginocchio in volo con doppio picco | arco simmetrico a metà passo | tallone alto all'inizio del volo (~20 cm), poi piede basso (~2 cm); flessione in volo ~64° con un solo picco |
| Braccia che “pompano” e si fermano a ogni appoggio doppio, fase sbagliata | seno della fase di volo (zero in appoggio doppio) | pendolo continuo in fase con il piede opposto, 60 ms in ritardo, gomito più piegato in avanti |
| Rotazione del bacino in fase sbagliata, nessuna inclinazione laterale | stessa causa | fase continua del passo: rotazione massima al contatto, inclinazione ±2,3°, torace in controrotazione, testa stabilizzata |
| Scatti a inizio/fine camminata | interruttori on/off (`moving`) | pesi continui dalla velocità |
| Scale: due gradini per passo, a velocità di cammino | pianificatore da terreno piano | passi pianificati: un gradino per passo, piede tutto sul gradino, cadenza da salita, bacino che sale gradualmente |
| Corsa: 240 passi/min, braccia tese, niente fase di volo | tempi da camminata accelerata | ≈165 passi/min, volo 0,1 s, gomiti a ~90°, calcio del tallone, bacino più basso in appoggio |

## QA dopo la modifica (misurato)

- **Libreria 14 clip** (`qa/animation_library_qa.json`): errore IK massimo **0,0 mm**, fotogrammi al limite articolare **0**, scivolamento del punto d'appoggio **0,0 mm**. Il controllo ora segue il punto che tocca davvero: tallone durante la discesa sulla pianta, metatarsi durante il distacco.
- **Scena benchmark** (`qa/animation_qa.json`): errore IK massimo 5,2 mm, scivolamento 0,0 mm, compenetrazione piede/suolo 0,0 mm (ora anche tallone), presa maniglia 0,0 mm, distanza minima dalla porta 8,9 cm, camera–mobili min 36,0 cm.

## Limiti dichiarati

- La coscia oscilla di ~54° contro ~40–50° tipici: le gambe di questo modello (anca a 0,515·altezza) sono un po' corte per un passo di 0,70 m.
- La corsa è stata corretta e controllata a vista e con la QA (IK 0), ma non ha ancora metriche dedicate come la camminata.
- Le clip di confronto A/B/D/E del benchmark stili restano con la camminata v1 (sono lo storico del confronto); lo stile scelto C è stato rigenerato.
- Le metriche di riferimento sono ordini di grandezza; il criterio finale resta la lettura a occhio dei video prima/dopo.

