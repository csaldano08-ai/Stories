# EP001 — Mappe

**Dati**
- Natural Earth, dominio pubblico: terre emerse e isole minori a 1:10m per il dettaglio, terre a 1:50m per il mondo.
- `tools/prep_map.py` (shapely) ritaglia il riquadro Atlantico (82°W–22°E, 14°N–62°N) e semplifica i contorni (tolleranza 0,008°).
- Il risultato è `engine/data/atlantic.json`: anelli lon/lat con un livello alto e uno basso.

**Resa.** La carta è vettoriale e viene dipinta in tre livelli di dettaglio (mondo, regione, dettaglio) su una sfera in km, `engine/mapsys.js` + `engine/geo.js`. Non usa texture fotografiche ingrandite, quindi non sfoca a nessuno zoom. Proporzioni e posizioni sono geografiche: non è una proiezione stirata per stare nel formato verticale.

**Luoghi** (`src/places.js`):

| Luogo | Coordinate | Stato |
|---|---|---|
| Incontro con la Dei Gratia | 38°20′N 17°15′W | documentato (posizione riportata negli atti) |
| Ultima annotazione sulla lavagna di bordo, 25 nov, presso Santa Maria (Azzorre) | — | stima moderna dal rilevamento annotato |
| New York (ancoraggio di Staten Island), Gibilterra, Genova | — | posizioni attuali dei luoghi |

**Linee di rotta**

| Stile | Significato | Rotte |
|---|---|---|
| Continua | documentata | — (nessuna rotta di questo caso è documentata punto per punto) |
| Tratteggiata | indicativa | New York → Azzorre; rotta della Dei Gratia |
| Puntinata rossa | sconosciuta | deriva dalla lavagna del 25 novembre al punto dell'incontro (nessuno sa cosa sia successo) |

La legenda è scritta a schermo nella scena («TRATTEGGIO: ROTTA INDICATIVA · PUNTINI ROSSI: PERCORSO NON DOCUMENTATO»).

**Dalla mappa al 3D.** Il segnalino della nave sulla mappa è lo stesso modello 3D usato nelle scene in mare: scala in metri, adattata alla distanza della camera in km. Nella picchiata finale cresce e il film dissolve sullo stesso punto in mare.

**Riuso per i documentari lunghi.** `makeMap({ layers })` accetta qualsiasi riquadro preparato con `prep_map.py`; marcatori, rotte e tempi sono dati. Il file `atlantic.json` serve tutti gli episodi atlantici.
