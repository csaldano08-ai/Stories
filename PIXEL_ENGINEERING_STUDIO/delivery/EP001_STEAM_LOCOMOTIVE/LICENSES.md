# Licences — what EP001 contains and whether it can be used commercially

Checked against the files actually used by this episode (grep of the source, sampler instrument table, font files).

| Material | Where | Licence | Commercial use |
|---|---|---|---|
| Episode code: `engine/*.js`, `episodes/ep001_steam/src/*.js`, `tools/*`, shaders | written for this project | project code | yes |
| three.js r170 | loaded at render time from the library's `node_modules` (not shipped here) | MIT | yes |
| Lemo-Opuscar render/mux tools and audio sampler | used as tools from `$LIB`, not copied into this project | MIT | yes |
| Fonts Barlow Condensed, Inter (`engine/fonts/`) | labels, titles | SIL OFL 1.1 (licence files shipped next to the fonts) | yes, never sell the fonts alone |
| Mallet samples (glockenspiel, marimba, vibraphone) | music stem | VCSL — Versilian Community Sample Library, **CC0 1.0** | yes, no credit needed |
| All other sound (synth voices, exhaust beats, rod knocks, rail joints, fire, boiling, steam, birds, wind) | synthesised in `audio/loco_audio.py` | project code | yes |
| Textures | none — flat palette + shader-generated hatching | — | — |
| Model | built in code (`engine/locomotive.js`), original design with the proportions of FS 740 | project | yes (no FS number, livery or logo) |
| Engineering facts | `ENGINEERING_SOURCES.md` (Wikipedia, Wikidata, Locobase, museum sites — cited) | facts are not copyrightable; text is our paraphrase | yes |

**Not used** (checked): Salamander piano (CC BY 3.0) and MuldjordKit drums (CC BY 4.0), which would need attribution; any
library demo music; any HDRI, photo or bitmap; any image or video generator. The library's documentation (CC BY-NC 4.0)
was read for technique only and is not reproduced in the deliverables. "HD-2D" is a third-party trademark and is not used
in any title; the format is called PIXEL ENGINEERING HD.

Nothing in this episode requires an on-screen credit.
