# EP001 Mary Celeste — Report QA

Tutte le misure sono state eseguite sul file esportato `EP001_MARY_CELESTE.mp4` o sui suoi sorgenti, con gli strumenti indicati. Dove un controllo non è stato possibile, è scritto.

## 1. File consegnato

| Voce | Valore misurato | Obiettivo |
|---|---|---|
| Risoluzione / fps | 1080×1920, 30/1 | 1080×1920, 30 fps |
| Durata | 102,63 s (3.079 fotogrammi) | 90–110 s |
| Video | H.264 High, 2 passate, circa 6,4 Mbit/s | — |
| Audio | AAC 256 kbit/s, 48 kHz | — |
| Loudness integrata (file finale) | −14,1 LUFS | −14 LUFS |
| True peak (file finale) | −1,3 dBTP | ≤ −1 dBTP |
| Segmenti neri / fermi immagine > 1,5 s | nessuno / nessuno | nessuno |

Strumento: `tools/qa_video.py` (ffmpeg ebur128, blackdetect, freezedetect); dati in `video.json`.

## 2. Narrazione

- Il film esportato è stato ritrascritto con faster-whisper (small, italiano) e confrontato parola per parola con i sottotitoli: corrispondenza **0,966 (207 parole del copione, 205 sentite)**.
- Differenze trovate (`video.json`):
  «sette»→«7», «sei»→«6», «per uso»→«peruso», «fuori uso»→«fuoriuso», «Il»→«I» (L03a), «accadde»→«accatte» (L06a)
- Numeri e parole composte («7», «peruso», «fuoriuso») sono convenzioni di scrittura di Whisper, non errori di pronuncia.
- «I 4 dicembre» al posto di «Il 4 dicembre» (L03a) compare anche nella ripresa isolata: può essere una «l» debole della voce sintetica o un errore di Whisper. Non l'ho verificato all'ascolto.
- «accadde» è sentito come «accatte» nel mix finale, ma nella presa isolata era trascritto correttamente: può dipendere dalla musica sotto la voce. Non verificato all'ascolto.
- Il nome «Mary Celeste» è trascritto correttamente in entrambe le frasi in cui compare (L02a, L03a). Prima della riformulazione era «l'Ammeri Celeste».
- Per ogni presa (tutte in `voice/cast*/report.json`):
  - somiglianza con la voce di riferimento 0,93–0,95;
  - frequenza fondamentale mediana 81–104 Hz.
- Non ho potuto ascoltare l'audio: ho valutato naturalezza e tono solo con misure (variazione di f0, trascrizione), non con l'orecchio.

## 3. Audio (`audio_master.json`, `tools/qa_audio.py` sul master)

| Voce | Valore |
|---|---|
| Loudness integrata / LRA | −14,0 LUFS / 3,1 LU |
| True peak | −1,5 dBTP |
| Campioni ≥ 0,999 (clipping) | 0 |
| Offset DC | −0,000009 |
| Ronzio 50/60/100/120 Hz rispetto alle bande vicine | −1,9 / −0,5 / +2,4 / −0,4 dB: nessun picco stretto, quindi nessun ronzio |
| Secondo più silenzioso | −30,9 dBFS a 102 s, sulla coda della musica. Piattezza 6–16 kHz 0,32: non è un fruscio bianco (sarebbe vicino a 1) |

- Gli stem sono separati: voce, musica, ambiente, foley, effetti.
- La musica sta circa 8 dB sotto la voce mentre si parla.
- Gli effetti partono un fotogramma dopo l'evento a cui sono legati, e gli eventi vengono dalla timeline del film (`events.json`).
- Il conteggio dei whoosh è zero: il passaggio alla mappa usa un fruscio di carta a bassa frequenza.

## 4. Immagine nel tempo (`temporal.json`, `tools/qa_temporal.py`)

- Metodo: differenza media assoluta tra fotogrammi consecutivi, su 135×240 in scala di grigi.
  - Un «salto» è un fotogramma che supera di 4 volte la mediana dei ±15 fotogrammi vicini.
  - Lo sfarfallio si misura come inversioni di luminosità maggiori di 1,5 livelli per due fotogrammi di fila.
- **Primo passaggio sul film esportato: 16 salti non pianificati e 129 inversioni.** Le cause sono in `CHANGELOG.md`:
  - rotazione improvvisa della camera;
  - camera sotto la superficie del mare;
  - cartella e schede che comparivano dal nulla;
  - finale con transizione invertita;
  - sezione dell'ipotesi B che sfarfallava, per un difetto del metodo a stencil;
  - un fotogramma con la cappa del ponte sbagliata.

  Sono state tutte corrette e i blocchi interessati sono stati ri-renderizzati.
- **Passaggio finale: 5 inversioni di luminosità (0,16 % dei fotogrammi).**
- Salti ancora segnalati dallo strumento, ciascuno controllato fotogramma per fotogramma:
  - 39,8 s: lo stacco pianificato (azione parallela sulla lancia).
  - 14,2 s: comparsa dei marcatori e delle etichette di New York sulla mappa (differenza media 7–8 livelli; dissolvenza breve).
  - 50,9 s: inizio della transizione a iride stiva → foto (match cut pianificato).
  - 58,4 s: la scheda «acqua» che entra dal bordo.
  - 61,5 s: la copertina della cartella che si apre davanti alla camera. È un movimento continuo su 4 fotogrammi, non una discontinuità.
  - 62,0 s: transizione a iride verso l'ipotesi A (pianificata).
- Transizioni: 4 tipi (dissolvenza, iride o maschera d'oggetto, tendina di nebbia, stacco). Gli stacchi netti sono 2 su 11 passaggi.

## 5. Modelli (`models.json`, `tools/qa_models.mjs` + `src/test_export.js`)

| Controllo | Risultato |
|---|---|
| Parti sezionabili chiuse e orientate (ponte, tuga, tuga di prua, acqua, pompe) | 0 spigoli aperti, 0 avvolgimenti incoerenti, volumi positivi |
| Scafo | 0 avvolgimenti incoerenti, volume positivo. **8 spigoli aperti** nelle due cappe di estremità (poppa e prua, x = ±15,7 m): nel film la sezione è longitudinale e non le attraversa. Le cappe della sezione sono comunque geometriche ed esatte, non dipendono dalla chiusura |
| Barili | 1.320 posizionati, 0 coppie compenetrate, distanza minima 7 mm, 6 cm dal fasciame interno, 12 cm dalla chiglia. **Il modello contiene 1.320 barili, non 1.701**: con questa misura di barile e questa stiva semplificata (un solo ponte) non ce ne stanno di più senza compenetrazioni. Il numero 1.701 è il dato documentato e a schermo compare solo come tale; la stiva è etichettata «ricostruzione illustrativa» |
| Acqua nella stiva | Tutti i vertici dentro il fasciame interno (massimo −0,01 m); livello 1,07 m sopra la chiglia (testimonianza: ~3,5 piedi) |
| Figure in piedi sul ponte (10) | Suola meno ponte: massimo 1,3 mm (tolleranza 2 mm). Tutte dentro le murate. Errore IK 0, nessun arto allungato o bloccato |
| Rematori (8 fasi della vogata × 2) | Errore IK 0 m, nessun arto bloccato |
| Export | `mary_celeste.glb`, `yawl.glb`, `figures.glb` |

## 6. Controlli fatti solo sulle immagini

Sui fotogrammi di verifica e sul foglio contatti (`EP001_MARY_CELESTE_contact.jpg`):
- vele e alberi;
- funi collegate;
- camera che non attraversa geometrie non sezionate (dopo le correzioni);
- leggibilità dei testi (badge e titoli non sovrapposti, etichette dentro l'area sicura);
- mappa (proporzioni, rotte distinte per tipo).

Nessuna misura automatica per: vele contro alberi e pennoni, estremità delle funi, z-fighting generico.

Difetti residui visti e non corretti:
- Due spilli rossi delle schede sotto la cartella si vedono attraverso la copertina chiusa (60–61 s, piccoli).
- Sotto la chiglia, nelle viste in sezione, si vede il vuoto lasciato dal taglio (grigio chiaro), non mare. È una convenzione da spaccato, ma non è stato verificato che sia la soluzione migliore.
- Nell'oceano visto dall'alto nel finale restano chiazze chiare morbide, legate alla luce e non all'aliasing.

## 7. Formato orizzontale

- L'impaginazione 16:9 (`?fmt=h`) è stata provata su 6 fotogrammi fissi: obiettivo più largo, aree sicure e sottotitoli dedicati, nessun ritaglio dal centro.
- Il film orizzontale **non è stato renderizzato**.
- Problemi visti nella prova: etichette del porto sovrapposte tra loro, e la legenda della mappa troppo lunga (poi accorciata).

## 8. Fonti

Vedi `sources/FACT_REGISTER.md`. Le pagine sono state lette solo tramite estratti di ricerca, perché l'accesso diretto ai siti era bloccato nel container. Ogni affermazione del copione rimanda a una riga del registro (`SCRIPT.md`).
