# Source snapshot (EP001 as rendered)

Exact copy of the code that produced `../EP001_come_funziona_una_locomotiva_a_vapore.mp4`:
`engine/` (pipeline, cutaway, kinematics, particles, materials, model, world, fonts), `episodes/ep001_steam/` (page, film
timeline, labels, audio script, mastering step, event list), `tools/` (60 fps chunked renderer and the QA tools).
`episodes/ep001_steam/engine` is a symlink to `../../engine`, as in the studio. Needs the Lemo-Opuscar library at `$LIB`
(three.js r170 and the render tools); steps in `../TECHNICAL_REPORT.md` §9.
