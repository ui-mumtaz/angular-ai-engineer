#!/bin/bash
# Build a lesson's slides with placeholder timings, before the voice is ready. Usage (from lessons/): bash fake_build.sh <lesson dir> <NN>
cd "$1/video" || exit 1; T=$(python -X utf8 fake_words.py | tr -d '\r'); mkdir -p project
PYTHONIOENCODING=utf-8 python build_lesson.py scenes_l$2.py ../01-voiceover-script.md fake_words.json project $T > build.log 2>&1
grep -E "⚠|Error" build.log || echo "Lesson $2: no warnings, $(grep -c '→' build.log) scenes, $T s"; tail -4 build.log | cut -c1-300
