#!/bin/bash
# After the word check: pace the recording, master it, build the scenes. Usage (from lessons/): bash voice_build.sh <lesson dir> <NN>
set -e
L="$PWD/$1"; N=$2; A="$(cygpath -m "$L")"; PY="/c/AI/AI Video Editor/Tools/chatterbox/.venv/Scripts/python.exe"; HERE="$(cygpath -m "$PWD")"
"$PY" -X utf8 "$HERE/pace.py" "$A/audio/l${N}_user_v1.wav" "$A/audio/qc/l${N}_user_v1.json" "$A/audio/RECORD-lesson-$N.txt" "$A/audio/l${N}_paced.wav"
cd "$L/video"; mkdir -p project/assets; cp ../audio/l${N}_paced.json words.json
bash master.sh ../audio/l${N}_paced.wav m0.wav </dev/null
ffmpeg -v error -y -i m0.wav -af "volume=1.7dB,aresample=192000,alimiter=limit=0.82:attack=5:release=60:level=disabled,aresample=48000" -ar 48000 m1.wav </dev/null
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 m1.wav | tr -d '\r' | python -c "import math; print(math.ceil((float(input())+1.0)*10)/10)")
ffmpeg -v error -y -i m1.wav -af "apad=whole_dur=$D" narration_master.wav </dev/null; cp narration_master.wav project/assets/narration.wav
echo "Lesson $N: length $D s"
ffmpeg -hide_banner -nostats -i narration_master.wav -af "ebur128=peak=true:framelog=quiet,silencedetect=noise=-40dB:d=0.92" -f null - </dev/null 2>&1 | grep -E "I:  |Peak:|silence_end" || true
PYTHONIOENCODING=utf-8 python build_lesson.py scenes_l$N.py ../01-voiceover-script.md words.json project $(python -c "print(round($D-1.0,1))") > build.log 2>&1
grep -E "⚠|Error" build.log || echo "build: no warnings"
python -X utf8 - <<'P'
import re
e = [float(x) - .95 for x in re.findall(r'→\s+([\d.]+)', open('build.log', encoding='utf-8').read())]; k = -(-len(e) // 3)
print(len(e), 'scenes')
for i in range(3): open(f'at{i}.txt', 'w').write(','.join(f'{x:.2f}' for x in e[i * k:(i + 1) * k]))
P
