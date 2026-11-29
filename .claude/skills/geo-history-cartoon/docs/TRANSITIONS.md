# Transition library (all motivated by an object or a camera path; no random wipes)

| # | Transition | How it is built | EP001 use |
|---|---|---|---|
| 1 | Orbit → pull-out to the ocean | one `geoCamera` key track, distance in log space | wealth island → the Pacific (0–9.6 s) |
| 2 | Globe → place dive | same track, tilt 0→35°, the place rises from the sea (`group.scale.y` 0.03→1) | Earth → Nauru (10.4–15.4 s) |
| 3 | Rewind in time | history uniform `mined` runs backwards with a year counter | 2020s → c. 1900 (14.5–15.5 s) |
| 4 | Surface → geological section | clipping plane sweeps the camera side away, a strata wall follows the real profile | 19.4–20.4 s |
| 5 | Section layer → same layer under a character | `match` composite (scale-matched dissolve) onto a paper stage whose ground card uses the section's palette | 22.35–22.95 s |
| 6 | Object → place (through the object) | dolly into the held sample, `iris` mask opens on the mine | 28.55–29.35 s |
| 7 | Machine → ship → route | the camera follows the ship and climbs; amber great-circle routes grow | 34.5–37.6 s |
| 8 | Route → chart | the chart's polyline is resampled from the route's on-screen points and eased into data space (`overlay.chart({from, morph})`) | 37.5–38.4 s |
| 9 | Chart → office wall board | the overlay chart's box is the board's projected plot area from the board camera; the board draws the same series; the camera pulls back | 38.6–40.2 s |
| 10 | Desk model → real island | push into the desk model (same mesh and material), `match` dissolve onto the world camera with the same tilt/heading/fov | 49.4–52.9 s |
| 11 | Map → environmental change | same camera, the history uniform advances; the chart turns red as it falls | 53–64 s |
| 12 | Office window → island | push into the window, scale-matched dissolve | 69.45–70.25 s |
| 13 | Island → Earth | the opening's pull-out, reversed in tone | 75.6–82.2 s |

Compositor modes in `main.js`: `cut`, `match` (zoom A out / B in while dissolving), `iris` (circle from a point),
`window` (a rectangle growing to full frame). Two sets are rendered only during the transition frames.
