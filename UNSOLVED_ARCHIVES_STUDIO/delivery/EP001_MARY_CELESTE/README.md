# UNSOLVED ARCHIVES · EP001 «La nave che perse tutto il suo equipaggio» — consegna

| File / cartella | Contenuto |
|---|---|
| `EP001_MARY_CELESTE.mp4` | Il film: 1080×1920, 30 fps, H.264 + AAC 48 kHz, −14 LUFS |
| `EP001_MARY_CELESTE_contact.jpg` | Foglio contatti: un fotogramma al secondo |
| `SCRIPT.md` | Copione finale; categoria e riferimento al registro per ogni frase |
| `STORYBOARD.md` | Scene, inquadrature, movimenti di camera, transizioni, testi a schermo, suono |
| `CHANGELOG.md` | Cosa è stato corretto e come è stato visto |
| `sources/FACT_REGISTER.md` | Registro dei fatti: affermazione, fonte, data, certezza, discrepanze, uso visivo; elenco fonti e limiti della ricerca |
| `models/` | Modelli 3D in GLB (Mary Celeste con stiva, barili, acqua e pompe; lancia; figure d'epoca) e misure di QA (`models.json`) |
| `maps/` | Dati cartografici (Natural Earth, vettoriali), luoghi con stato (documentato o stimato), note sulle rotte |
| `animations/` | Timeline reale (`timeline.json`: inizio e fine di ogni frase, marcatori di scena) ed eventi sonori sincronizzati (`events.json`) |
| `audio_stems/` | Stem FLAC (voce, musica, ambiente, foley, effetti), master finale, crediti degli strumenti campionati |
| `assets/` | Palette e licenze dei font (tutti OFL) |
| `qa/` | Report QA e misure grezze (audio, temporale, video, modelli) |
| `skill/` | La skill `unsolved-archives` e l'audit delle skill esterne |
| `source/` | Codice sorgente completo dello studio (motore, episodio, strumenti), senza le dipendenze |

Il film non è stato pubblicato da nessuna parte.

Per rigenerarlo serve la libreria Lemo-Opuscar (three.js r170 e Chromium headless) più il venv Chatterbox per la voce. I passaggi sono in `skill/SKILL.md`.
