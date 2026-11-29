# Master soundtrack — analysis notes

File: `audio/master/en_italiano_cantar_s.mp3` (title tag "En italiano cantarás", artist tag "FrameAcademy"), 66.75 s, MP3 48 kHz stereo 128 kb/s, SHA-256 `4d6e827d…023af`. **Never modified**; all analysis runs on copies in `audio/analysis/` (rebuild: `tools/venv/bin/python tools/analyze_audio.py audio/master/en_italiano_cantar_s.mp3`).

Tools: faster-whisper large-v3 (int8, CPU) on the full mix and on an isolated vocal stem (UVR-MDX-NET-Voc_FT via audio-separator, analysis only), librosa beat tracking and pYIN pitch, SpeechBrain ECAPA speaker embeddings.

## Structure (measured)

| Time | What is there | Confidence |
|---|---|---|
| 0.0 – 8.5 s | music only (no vocal energy in the stem) | high |
| 8.6 – 10.1 s | **Paco** (tag "Character 1"): "¿Ya me enseñas italiano?" | medium-high ("ya" weak) |
| 10.5 – 12.2 s | **Milo** ("Character 2"): "¡Claro que sí!" | high |
| 12.9 – 13.7 s | a second short tag, heard as "Character 2" (or "Ciao") | ⚠ uncertain: mouth moves, no subtitle |
| 14.0 – 16.4 s | music only | high |
| 16.4 – 18.4 s | **Paco**: "¿Cómo se dice gato?" | high |
| 18.5 – 20.5 s | **Milo**: "¡Gatto, gatto, gatto!" | medium (×3 in the Italian pass, ×2 in the Spanish one) |
| 20.4 – 22.4 s | **Paco**: "¿Y cómo se dice ratón?" | high |
| 22.5 – 24.2 s | **Milo**: "¡Topo, topo, topo!" | high |
| 24.4 – 26.5 s | **Paco**: "¿Cómo se dice queso?" | high |
| 26.6 – 28.7 s | **Milo**: "¡Formaggio, formaggio!" | medium (heard "por macho", as "formaggio" was heard "por mayo" elsewhere) |
| 28.7 – 34.3 s | refrain: "Gato, gatto, ratón, topo, queso, formaggio" | high; the first "gato" is the weakest word |
| 34.6 – 36.4 s | "Aprendemos poco a poco" | high |
| 36.6 – 40.4 s | "Una palabra, otra más" | high |
| 42.4 – 44.0 s | "En italiano cantarás" | high (title line) |
| 44.0 – 52.7 s | music only (instrumental break) | high |
| 52.7 – 54.4 s | **Paco** (Character 1, asks): "¿cómo se dice amigo?" | medium (words); speaker confirmed by the user |
| 54.8 – 56.4 s | **Milo** (Character 2, answers): "amico" (the Italian pass hears "amico", the Spanish pass "amigo") | medium (words); speaker confirmed by the user |
| 56.7 – 58.4 s | **Paco** (Character 1): "grazie, amico" or "gracias, amigo" — the two passes disagree | ⚠ words uncertain; speaker confirmed |
| 59.9 – 60.5 s | "Gracias" / "Grazie" (very short) heard by Whisper on the mix only | ⚠ uncertain: the isolated vocal stem has no energy after 59 s, so it is treated as music (no subtitle, no mouth movement) |
| ~61 – 63 s | music tail, fade; silence from ~63.5 s | high |

Tempo **117.5 BPM** (beat every 0.511 s), first beat 0.232 s; downbeat phase estimated from low-end energy (verify by ear before locking cuts).

**Correction (2026-11-29, second pass).** The first analysis transcribed the whole track at once and found no words in 8.5–28.3 s, so that span was treated as wordless vocalise. Transcribing the isolated vocal stem in short windows (`analysis/transcript_vocals_windows.json`) recovers a clear sung dialogue there, each line preceded by its speaker tag. The preview was restaged on it. A lyric reconstruction proposed from outside ("Hola, Milo, ¿cómo estás?…") was checked against the stem, also with its words given to Whisper as a prompt: those words are not in the track.

## Flags for the user (not invented, not decided)

1. ~~No spoken dialogue at the start~~ → the opening conversation is there, **sung** over the music from 8.6 s (see the table). Resolved.
2. **The words "Character uno / Character dos" are sung.** They look like speaker tags from the song's lyric sheet that were sung into the track. Keep them in the subtitles as heard, or treat them as cues and leave them out of the karaoke?
3. ✅ **Resolved by the user (2026-11-29): the mouse asks, the cat answers → Character 1 = Paco, Character 2 = Milo.** Background, for the record: speaker assignment is not measurable here. Pitch follows the melody, and ECAPA speaker embeddings on singing show no two clear groups (cosine similarities 0.2–0.6 across all segments). It may be one singer performing both parts. Only the tagged lines give an order: Character 1 asks (52.7 s), Character 2 answers (54.8 s), Character 1 thanks (56.7 s). Open: who sings the untagged lines (30–44 s)? Proposed default, following the same logic: Paco sings the Spanish word, Milo answers with the Italian one, and they share the refrains.
4. ~~Words unknown at 8.5–28.3 s~~ → resolved by the windowed pass (dialogue above). Still uncertain: "ya" at 9.3 s, the number of "gatto" at 19.3 s, the short tag at 12.9 s.
5. **Language of 56.7–58.4 s and 60 s** ("grazie amico" vs "gracias amigo"): needed for the gold/green subtitle colour.

## Defaults applied for the preview (user: "sì" to the proposals, 2026-11-29)

| Open point | Applied in the preview | Change later? |
|---|---|---|
| Variants | Milo A + Paco A | any variant swaps in one line (`buildMilo('B')`) |
| Sung "Character uno / dos" | not in the subtitles; the singer's mouth still moves (each tag also tells who sings the next line) | `tags` in `tools/build_lyrics.py` |
| Refrain vocabulary (28.7–34.3 s) | Spanish word Paco, Italian word Milo | |
| 56.7 s "grazie, amico" / "gracias, amigo" | Italian (green), marked uncertain in the ASS | after the user listens |

## Vocabulary detected (for 3D objects and ES → IT cards)

| ES | IT | First sung | Object |
|---|---|---|---|
| gato | gatto | ~17.8 s / ~19.3 s | a faceted cat figurine (a nod to Milo) |
| ratón | topo | ~21.9 s / ~23.3 s | a faceted mouse figurine (a nod to Paco) |
| queso | formaggio | ~26.1 s / ~27.4 s | a faceted wedge of cheese |
| amigo | amico | ~53.9 s / ~55.9 s | two hands in a handshake, or the pair framed together |
| gracias | grazie | ~57.6 s | (card only) |

Files: `analysis/beats.json`, `analysis/transcript_{es,it,auto}.json` (mix), `analysis/transcript_vocals.json` and `analysis/voices_vocals.json` (stem), `analysis/speakers.json`, `analysis/intro_0-30s.json`.
