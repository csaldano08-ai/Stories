# QA standard (measured on the exported film unless stated)

| Area | Check | Tool | Pass |
|---|---|---|---|
| Format | 1080×1920, 30 fps, H.264 yuv420p, AAC stereo 48 kHz, duration | ffprobe | as specified |
| Loudness | integrated −14 LUFS ±1, true peak ≤ −1 dBTP | ffmpeg ebur128 (peak=true) | yes |
| Speech | every line transcribed back from the final mix | faster-whisper on the mp4 | word match (spelling/number variants listed) |
| Voice takes | ASR, speaker similarity, pitch spread, pause noise floor, truncation, clipping | cbx_tts.py report | per report |
| Black/frozen | black frames, long frozen stretches | ffmpeg blackdetect / freezedetect | only intended |
| Picture | contact sheet every 0.5 s; 0.2 s strips of every hard action and transition | ffmpeg tile, looked at | — |
| Rigs | IK clamps (a hand that could not reach its target), per character and time | `window.QA_INFO()` | 0 unintended |
| Contacts | hand-on-object frames (folder, cover edge, ledger, sample) | stills at contact times | fingers on the object |
| Geography | coastline = source polygon; markers on true lon/lat; labels on the right side of the globe | code + stills | — |
| Data | every on-screen number traced to FACTS_VERIFIED.md | manual table in the QA report | 100 % |
| Labels | reconstruction / dramatisation / schematic badges present where needed | stills | — |

What these tools cannot verify (say so in the report): nobody listened with ears; temporal aliasing and shimmer
are judged by eye on strips, not measured; lip sync is envelope-driven, not phoneme-accurate; colour on other
displays; whether a viewer reads the badges.
