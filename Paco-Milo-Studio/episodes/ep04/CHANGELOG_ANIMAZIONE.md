# Episodio 04 — Changelog delle migliorie di animazione e render

Tutte le migliorie sono nel motore condiviso (`engine/act.js`, `engine/kinetic.js`, `assets/characters/rigs/face.js`),
**attivabili per episodio** (`fluid: true` sull'attore): gli episodi 1–3 restano identici, i prossimi le ereditano.
Confronto prima/dopo sulla stessa scena: `renders/ep04_compare/confronto_animazioni_ep04.mp4`
(2,4–9,6 s, a sinistra il livello dell'ep03, a destra il nuovo; `sh renders/ep04_compare/run.sh` lo rigenera).

## Livello FLUID (`engine/act.js`)

| Migliora | Come |
|---|---|
| Overlapping action, rigidità delle pose | la posa chiave è letta con un ritardo per articolazione: bacino 0, colonna 20 ms, busto 40, collo 70, testa 90, spalle 50, gomiti 90, polsi 140, dita 170 → il cambio di posa "scorre" nel corpo invece di muovere tutto insieme |
| Anticipazione + follow-through | le transizioni delle braccia usano una curva back-in-out (piccola contro-mossa prima, leggero superamento dopo, assestamento) |
| Polsi e dita (niente mano a blocco) | il polso segue la velocità dell'avambraccio di ~0,1 s prima (trascinamento), le dita si aprono un po' con la velocità |
| Trasferimento del peso, pose vive | ogni 2,6–4,2 s (schedule deterministico) il peso passa su una gamba: rollio del bacino, contro-rollio di busto e testa, ginocchio libero che si ammorbidisce |
| Micro-movimenti secondari | deriva lenta e indipendente su colonna, busto, collo, testa, spalle, gomiti, polsi; respiro che arriva alle spalle |
| Rotazione coordinata bacino/busto, mobilità delle spalle | il bacino segue il 28 % della torsione del busto; un braccio alzato solleva quel lato del busto |
| Foot locking | **IK delle gambe**: il piede a terra torna nel punto in cui è piantato, le gambe assorbono ondeggiamenti e spostamenti di peso; lo step-touch non sposta più il corpo (solo peso) |
| Rotazioni sul posto | passi di rotazione: durante le svolte i piedi si alzano e si riappoggiano invece di strisciare |
| Recitazione facciale | sorriso asimmetrico (`smirk`, nuovo controllo del rig), sopracciglia che respirano indipendenti, saccadi degli occhi (salti e fissazioni, non scivolamenti), scatti delle orecchie uno alla volta |
| Interazioni fisiche | IK sulla **punta del dito** (non sul pugno) per tasti e pad; un'unica programmazione dei colpi muove il dito (avvicinamento, colpo accelerato, rilascio) e abbassa il tasto / accende il pad nello stesso fotogramma |

## Misure (tutto l'episodio, `tools/qa_motion.mjs`, 30 campioni/s)

| | ep03 (prima) gatto / topo | ep04 (dopo) gatto / topo |
|---|---|---|
| Fotogrammi con posa congelata | 4,4 % / 11,4 % | **1,4 % / 5,3 %** |
| Il polso ruota nei gesti (non mano rigida) | quasi mai (ritardo −100 / −67 ms) | **sì, segue la spalla di +67 ms** |
| Gesti in cui polso e spalla partono insieme | — | 19 % / 21 % (era 37–42 % prima del trascinamento ritardato) |
| Scivolamento del piede d'appoggio da fermi (99° percentile) | 58 / 73 cm/s | **5,5 / 18 cm/s** |

## Tipografia (`engine/kinetic.js`)
- scambio comico di parola: **MICROFONO → ¿TELÉFONO?** (ribaltamento, barratura, ritorno)
- stile "beat": la parola pulsa una volta per battito misurato (RITMO), accenti grafici sui battiti (RITMO, RIMA)
- sillabe in numero libero (TAS·TIE·RA)

## Anti-aliasing (test `renders/ep04_aa/`, stesso secondo a 1080×1920)

| Supersampling | tempo/fotogramma (2 worker) | tremolio / dettaglio dei bordi |
|---|---|---|
| 1× (+ MSAA 4×) | 2,4 s | 0,41 |
| 1,5× | 5,2 s | 0,40 |
| **2× (2160×3840 → 1080×1920)** | 9,3 s | 0,40 |

Il multisampling già presente gestisce bene i bordi in movimento (tremolio proporzionale al dettaglio a ogni livello);
il supersampling toglie la scalettatura delle linee sottili (baffi: `episodes/ep04/qa/aa_baffi_1x_1.5x_2x.png`) e aumenta la
nitidezza senza sfocare. Scelto **2×** per il render finale. Sottotitoli disegnati direttamente a 1080×1920: sempre nitidi.
