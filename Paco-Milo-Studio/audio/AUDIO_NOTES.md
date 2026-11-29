# Master soundtrack — analysis notes

File: `audio/master/en_italiano_cantar_s.mp3` (title tag "En italiano cantarás", artist tag "FrameAcademy"), 66.75 s, MP3 48 kHz stereo 128 kb/s, SHA-256 `4d6e827d…023af`. **Never modified**; all analysis runs on copies in `audio/analysis/` (rebuild: `tools/venv/bin/python tools/analyze_audio.py audio/master/en_italiano_cantar_s.mp3`).

Tools: faster-whisper large-v3 (int8, CPU) on the full mix and on an isolated vocal stem (UVR-MDX-NET-Voc_FT via audio-separator, analysis only), librosa beat tracking and pYIN pitch, SpeechBrain ECAPA speaker embeddings.

## Structure (measured)

| Time | What is there | Confidence |
|---|---|---|
| 0.0 – 8.5 s | music only (no vocal energy in the stem) | high |
| 8.5 – 14.0 s | **voice present, no recognisable words** (likely vocalise / "oh-oh") | ⚠ words unknown |
| 14.0 – 16.5 s | music only | high |
| 16.5 – 28.3 s | **voice present, no recognisable words** | ⚠ words unknown |
| 28.5 – 30.0 s | a short sung phrase; Whisper outputs "Charácter 1" on the mix and hallucinations ("¡Suscríbete!", "Grazie per la visione!") on the stem | ⚠ uncertain |
| 30.0 – 34.3 s | "Ratón… topo, queso… formaggio" | medium: "ratón" heard as "Rato/Ratón", "formaggio" heard as "por mayo" on the mix and clearly on the stem |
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

## Flags for the user (not invented, not decided)

1. **No spoken dialogue at the start.** The brief describes an opening conversation before the music; the track has music from 0 s and the first vocal at 8.5 s with no words. Is the opening meant to be a different audio file, or should the opening be staged as a wordless "conversation" over the intro?
2. **The words "Character uno / Character dos" are sung.** They look like speaker tags from the song's lyric sheet that were sung into the track. Keep them in the subtitles as heard, or treat them as cues and leave them out of the karaoke?
3. ✅ **Resolved by the user (2026-11-29): the mouse asks, the cat answers → Character 1 = Paco, Character 2 = Milo.** Background, for the record: speaker assignment is not measurable here. Pitch follows the melody, and ECAPA speaker embeddings on singing show no two clear groups (cosine similarities 0.2–0.6 across all segments). It may be one singer performing both parts. Only the tagged lines give an order: Character 1 asks (52.7 s), Character 2 answers (54.8 s), Character 1 thanks (56.7 s). Open: who sings the untagged lines (30–44 s)? Proposed default, following the same logic: Paco sings the Spanish word, Milo answers with the Italian one, and they share the refrains.
4. **Words unknown at 8.5–14 s and 16.5–28.3 s.** If there are lyrics there, please send the lyric sheet; otherwise they are animated as vocalise (open vowels, no subtitles).
5. **Language of 56.7–58.4 s and 60 s** ("grazie amico" vs "gracias amigo"): needed for the gold/green subtitle colour.

## Defaults applied for the preview (user: "sì" to the proposals, 2026-11-29)

| Open point | Applied in the preview | Change later? |
|---|---|---|
| Variants | Milo A + Paco A | any variant swaps in one line (`buildMilo('B')`) |
| Intro without dialogue | staged as a wordless conversation (looks, wave, reactions, the cheese gag) | yes, if a dialogue track arrives |
| Sung "Character uno / dos" | not in the subtitles; the singer's mouth still moves | one flag in `tools/build_lyrics.py` |
| Vocalise 8.6–14.3 s, 16.6–21.1 s | Milo | split point measured at 21.13 s (quietest frame) |
| Vocalise 21.1–28.4 s and the tag at 28.5 s | Paco | |
| 56.7 s "grazie, amico" / "gracias, amigo" | Italian (green), marked uncertain in the ASS | after the user listens |

## Vocabulary detected (for 3D objects and ES → IT cards)

| ES | IT | First sung | Object |
|---|---|---|---|
| ratón | topo | ~30.2 s | a faceted mouse figurine (a nod to Paco) |
| queso | formaggio | ~32.5 s | a faceted wedge of cheese |
| amigo | amico | ~53.9 s / ~55.9 s | two hands in a handshake, or the pair framed together |
| gracias | grazie | ~57.6 s | (card only) |

Files: `analysis/beats.json`, `analysis/transcript_{es,it,auto}.json` (mix), `analysis/transcript_vocals.json` and `analysis/voices_vocals.json` (stem), `analysis/speakers.json`, `analysis/intro_0-30s.json`.
