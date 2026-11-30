# EP001 Mary Celeste — Changelog

Ogni voce dice cosa era sbagliato, come è stato visto e cosa è cambiato.

## Ricerca e testo
- Registro dei fatti costruito su fonti primarie e istituzionali (Fay 1942, atti di Gibilterra via Dalhousie, RMG, Britannica, Smithsonian 2007, UCL 2006). Le pagine sono state lette solo attraverso estratti di ricerca: l'accesso diretto ai siti era bloccato dalla rete del container (scritto in testa al registro).
- Testo fornito corretto in 5 punti (vedi `SCRIPT.md`): «era di» al posto di «comprendeva»; «l'unica lancia» al posto di «la scialuppa di salvataggio»; «il loro destino» al posto di «il destino dell'equipaggio»; data e zona dell'incontro; «il primo ufficiale e alcuni uomini».
- L05b divisa in due frasi (L05b + L05c): in un'unica frase il sintetizzatore produceva parole inesistenti («akesche», «applies») dopo «suggerisce», con entrambe le voci provate.

## Voce
- Scelta la voce NICOLA (riferimento italiano nativo, f0 ≈ 90 Hz, somiglianza 0,94) rispetto ad ADAM (accento inglese).
- «la Mary Celeste» veniva letta «l'Ammeri Celeste»: riformulato in «la nave Mary Celeste». Per L03a la grafia «Meri» nel testo parlato dà la pronuncia corretta; il sottotitolo resta «Mary».
- L03a: provate 3 varianti × 2–3 seed (con «avvistò» e con «incontrò»); scelta la variante con «avvistò» in cui «Dei Gratia» e il nome della nave sono trascritti correttamente.
- L05a: «vapori» trascritto «vaporei»/«dapori» nelle prime due prese; rigenerata, terza presa corretta.
- L06c: la prima presa terminava con una parola inventata («Maripima»); usata la seconda.

## Modelli
- Barili compenetrati: i livelli erano impilati a 0,97 × diametro (1,7 cm di sovrapposizione). Ora sono stivati «bilge and cantline» (ogni livello si incastra tra i barili sotto). Verifica: 0 coppie sovrapposte, distanza minima 7 mm.
- Scafo, ponte e acqua della stiva avevano facce con avvolgimento incoerente (47, 24 e 44 spigoli; ponte con volume negativo, cioè normali invertite). Aggiunto `orientConsistently` (riempimento per adiacenza), applicato prima del controllo del volume. Ora 0 spigoli incoerenti e tutti i volumi positivi.
- La pelle interna dello scafo poteva incrociare quella esterna vicino alla chiglia: ora resta sempre all'interno.
- Piedi delle figure 8 mm sotto il ponte: corretta l'altezza della caviglia. Ora le suole sono entro ±1,3 mm.

## Immagini e camere
- Scrivania nera: il `near` enorme della camera della mappa restava attivo nelle inquadrature successive. Ora `near` e `far` vengono reimpostati a ogni inquadratura e passati alla profondità di campo.
- Immagini morbide: la profondità di campo usava `near`/`far` di default. Apertura del porto ridotta da 0,0009 a 0,00012.
- Mappa piena di marrone: il segnalino era un modello in metri scalato come se fosse in km (48.000 km). Ora la scala dipende dalla distanza della camera.
- Giunzioni visibili tra i livelli della mappa: ora tutti i livelli usano lo stesso colore piatto dell'oceano e la stessa griglia.
- Camera della stiva che attraversava l'albero di trinchetto e lo scafo prima della sezione: nuove chiavi; la sezione si apre prima del pull-out.
- Incontro: la camera passava dentro il bompresso e poi inquadrava mare vuoto. Ora gira attorno alla prua a distanza, passa dietro la lancia, sale sopra la murata e scende al boccaporto di prua.
- Porto: persone troppo piccole e nascoste dalla tuga. La camera ora scende da poppa verso la famiglia e poi segue il ponte verso l'equipaggio; luce ambiente aumentata.
- Ipotesi B: il pelo dell'acqua sezionato riempiva metà dell'inquadratura e la pompa non si leggeva. Camera alta sulla pompa smontata, con etichette «POMPA FUORI USO (testimonianza)» e «ACQUA NELLA STIVA (testimonianza)».
- Cartella delle ipotesi: la copertina ruotava verso il basso, dentro il tavolo, e la camera finiva troppo vicina. Ora la copertina si apre verso l'alto e la camera la guarda di taglio.
- Oceano del finale a strisce: le onde corte, viste da lontano, andavano in aliasing. Ora sfumano con la distanza nel vertex shader; spuma delle creste spezzata in punti; schiuma di contatto proporzionata alla barca; riflesso del sole ridotto (cielo coperto).
- Vele ammainate come grossi tubi bianchi: raggio ridotto.
- Sottotitolo di L03a troncato alla terza riga: le frasi lunghe ora si dividono in due parti alla virgola più vicina al centro, con tempi proporzionali.
- Scritte a schermo ricontrollate sul registro: la pompa fuori uso era etichettata «documentato», ma risulta dalla testimonianza di Deveau, ora «testimonianza»; la legenda della mappa diceva «tratteggiato rosso» per la deriva, che è disegnata a puntini rossi.

## Audio
- Musica originale sotto la soglia utile (−40 LUFS): ribilanciata a circa −27 LUFS integrati, con ducking di circa 8 dB sotto la voce.
- Master finale: −14,0 LUFS integrati, true peak −1,5 dBTP, nessun campione in clipping.
