#!/bin/bash
# Test the slides of a lesson with placeholder word times, before the voice is ready. Usage (from lessons/): bash draft.sh <lesson dir> <NN>
cd "$1/video" || exit 1; mkdir -p project; sed -i -E "s/lesson-[0-9]+/lesson-$2/" fake_words.py; T=$(python -X utf8 fake_words.py)
PYTHONIOENCODING=utf-8 python build_lesson.py scenes_l$2.py ../01-voiceover-script.md fake_words.json project $T > draft.log 2>&1
grep -E "⚠|Error|assert" draft.log || echo "no warnings"; grep -E "  lead " draft.log
S=$(grep -oE "\[SCREEN: [^]]+" ../01-voiceover-script.md | cut -d' ' -f2 | sort); U=$(grep -oE '^(big|[A-Z]+[0-9]*)\("[a-z0-9-]+"' scenes_l$2.py | cut -d'"' -f2 | sort)
echo "without a slide: $(comm -23 <(echo "$S") <(echo "$U") | tr '\n' ' ')"
