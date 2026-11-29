#!/bin/sh
# deliver.sh — EP001 final assembly + measured QA + delivery folder (run after out/video.mp4 exists)
# usage: sh tools/deliver.sh   (from GEO_HISTORY_STUDIO; sources LEMO env for ffmpeg 7+ and the Python venvs)
set -e
G=$(cd "$(dirname "$0")/.." && pwd); EP=$G/episodes/ep001-nauru; D=$G/delivery/EP001_NAURU; FINAL=$D/EP001_THE_ISLAND_THAT_SOLD_ITSELF.mp4
. /home/user/Stories/LEMO_CINEMATIC_LAB/tools/env.sh
mkdir -p "$D/qa" "$D/audio_stems" "$D/character_sheets" "$D/storyboard" "$D/source"
# 1. mux: two-pass loudnorm −14 LUFS, true peak ≤ −1 dBTP (library mux.sh), no film grain (vector/3D look)
cd "$LIB" && sh core/render/mux.sh "$EP/out/video.mp4" "$EP/audio/mix.wav" "$FINAL" 30 0
# 2. measurements
cd "$D/qa"
ffprobe -v error -show_entries format=duration,size,bit_rate:stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,sample_rate,channels -of json "$FINAL" > ffprobe.json
ffmpeg -hide_banner -nostats -i "$FINAL" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p' > loudness.txt
ffmpeg -hide_banner -nostats -i "$FINAL" -vf blackdetect=d=0.1:pix_th=0.08 -an -f null - 2>&1 | grep blackdetect > blackdetect.txt || true
ffmpeg -hide_banner -nostats -i "$FINAL" -vf freezedetect=n=0.002:d=1.5 -an -f null - 2>&1 | grep freeze > freezedetect.txt || true
$TTS_PY -c "
from faster_whisper import WhisperModel
m=WhisperModel('base.en',device='cpu',compute_type='int8')
segs,_=m.transcribe('$FINAL',language='en',word_timestamps=False)
open('whisper_final_mix.txt','w').write('\n'.join(f'{s.start:6.2f}-{s.end:6.2f} {s.text.strip()}' for s in segs))
"
# contact sheet every 0.5 s (168 frames) in 4 pages, and 0.2 s strips of the hard moments
for p in 0 1 2 3; do s=$((p * 21)); ffmpeg -v error -y -ss $s -t 21 -i "$FINAL" -vf "fps=2,scale=180:-1,drawtext=text='%{pts\:hms}':x=4:y=4:fontsize=14:fontcolor=white:box=1:boxcolor=black@0.5,tile=7x6" -frames:v 1 contact_sheet_$p.jpg; done
strip() { ffmpeg -v error -y -ss $2 -t $3 -i "$FINAL" -vf "fps=5,scale=216:-1,tile=${4}x1" -frames:v 1 strip_$1.jpg; }
strip rise_from_sea 12.6 2.0 10; strip section_cut 19.4 2.4 12; strip match_to_paper_stage 22.2 1.0 5; strip iris_into_mine 28.4 1.2 6
strip excavator_truck 29.2 2.4 12; strip route_to_chart 36.2 2.4 12; strip walk_and_place_folder 38.9 1.8 9; strip grab_and_open_folder 42.9 2.0 10
strip popup_collapse 48.9 1.4 7; strip desk_model_to_island 51.6 1.6 8; strip ledger_open 64.4 1.4 7; strip window_to_island 69.2 1.2 6; strip back_to_earth 76 6 10
# 3. stems as 24-bit FLAC (lossless), plus the premaster
cd "$EP/audio/stems"; for f in narrator dialogue music_mixed foley ambience sfx_transitions sfx_graphics; do ffmpeg -v error -y -i $f.wav -c:a flac -sample_fmt s32 -bits_per_raw_sample 24 "$D/audio_stems/$f.flac"; done
ffmpeg -v error -y -i "$EP/audio/mix.wav" -c:a flac -sample_fmt s32 -bits_per_raw_sample 24 "$D/audio_stems/full_mix_premaster.flac"
# 4. subtitles (.srt) from the story's cards and the real take lengths
cd "$EP" && node -e "
const fs=require('fs'); const src=fs.readFileSync('src/story.js','utf8').replace(/export /g,''); const m={}; new Function('m', src+';m.LINES=LINES')(m);
const dur=JSON.parse(fs.readFileSync('voices/dur.json','utf8')); const ts=s=>{const h=Math.floor(s/3600),mi=Math.floor(s/60)%60,se=Math.floor(s)%60,ms=Math.round((s%1)*1000);return [h,mi,se].map(v=>String(v).padStart(2,'0')).join(':')+','+String(ms).padStart(3,'0');};
let out=[],k=1; for(const L of m.LINES){const d=dur[L.id]; const tot=L.cards.reduce((a,c)=>a+c.length,0); let acc=0; L.cards.forEach((c,i)=>{const a=L.t+d*acc/tot; acc+=c.length; const b=i===L.cards.length-1?L.t+d+.35:L.t+d*acc/tot; out.push(k++ +'\n'+ts(a)+' --> '+ts(b)+'\n'+(L.who!=='NARRATOR'?L.who+': ':'')+c.replace(/\*\*/g,'')+'\n');});}
fs.writeFileSync('$D/subtitles_en.srt', out.join('\n'));"
# 5. documents, sheets, storyboard, source snapshot
cp "$EP/SCRIPT.md" "$D/SCRIPT.md"; cp "$G/research/FACTS_VERIFIED.md" "$D/SOURCES_FACTS_VERIFIED.md"; cp "$G/research/reference_analysis/ANALYSIS.md" "$D/REFERENCE_ANALYSIS.md"
cp "$EP"/bible/*.jpg "$D/character_sheets/"
tar -C "$G" --exclude=node_modules --exclude=out --exclude='*/audio/stems' --exclude='*/audio/mix.wav' --exclude='*/audio/voice/cast' --exclude='data/raw/ne_10m*' -czf "$D/source/GEO_HISTORY_STUDIO_source.tar.gz" engine tools episodes/ep001-nauru research data/raw assets package.json
ls -la "$D"
