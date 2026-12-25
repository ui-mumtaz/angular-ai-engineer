#!/bin/bash
# Build the scenes again without touching the voice. Usage (from lessons/): bash rebuild.sh <lesson dir> <NN>
cd "$1/video" || exit 1; D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 narration_master.wav </dev/null | tr -d '\r')
PYTHONIOENCODING=utf-8 python build_lesson.py scenes_l$2.py ../01-voiceover-script.md words.json project $(python -c "print(round($D-1.0,1))") > build.log 2>&1
grep -E "⚠|Error" build.log || echo "Lesson $2: no warnings, $(grep -c '  lead ' build.log) opening headings"
