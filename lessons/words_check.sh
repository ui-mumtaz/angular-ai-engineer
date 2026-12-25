#!/bin/bash
# bash words_check.sh <lesson dir> <NN>: transcript text, comparison with the reading text, and unsure words
d=$1; n=$2; q=$d/audio/qc/l${n}_user_v1
python -X utf8 -c "import json,sys;open(sys.argv[2],'w',encoding='utf-8').write(json.load(open(sys.argv[1],encoding='utf-8'))['text'])" $q.json $q.txt
R=$(cygpath -m "$PWD/$d/audio/RECORD-lesson-$n.txt"); T=$(cygpath -m "$PWD/$q.txt")
(cd "/c/AI/AI Video Editor/Tools/chatterbox" && .venv/Scripts/python.exe -X utf8 qc_compare.py "$R" "$T")
echo "--- unsure"; python -X utf8 lowp.py $q.json
