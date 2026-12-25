#!/bin/bash
# Check a lesson and picture every slide and opening heading. Usage (from lessons/): bash pictures.sh <lesson dir>
PY="/c/AI/AI Video Editor/Tools/chatterbox/.venv/Scripts/python.exe"; W=$(cygpath -m "$PWD/$1/video"); python -X utf8 lead_times.py "$W" > /dev/null
cd "$1/video" || exit 1; mkdir -p old; for d in snapsF0 snapsF1 snapsF2 snapsLead; do [ -d $d ] && mv $d "old/$d-$(date +%s)"; done
(cd project && timeout 900 npx hyperframes check . > ../check.log 2>&1 </dev/null)
for i in 0 1 2; do timeout 1500 npx hyperframes snapshot project --at "$(cat at$i.txt)" --no-end -o snapsF$i --timeout 150000 > snap$i.log 2>&1 </dev/null; "$PY" -X utf8 ../../sheets.py "$W" $i </dev/null; done
timeout 1500 npx hyperframes snapshot project --at "$(cat atlead.txt)" --no-end -o snapsLead --timeout 150000 > snaplead.log 2>&1 </dev/null; "$PY" -X utf8 ../../lead_sheet.py "$W" </dev/null
grep -E "error\(s\)|Check (passed|failed)|[1-9][0-9]* errors" check.log | cut -c1-160
