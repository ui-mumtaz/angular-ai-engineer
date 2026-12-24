# usage: seg_render.sh <project dir> <master wav> <final mp4 name>   (renders 300 s pieces, joins them, adds the master audio)
set -e
P="$1"; WAV="$2"; NAME="$3"; OUT="/c/AI/AI Video Editor/Export/Angular-AI-Engineer"
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$WAV"); END=$(py -c "import math;print(math.ceil($D))")
# fixed folder name: finished pieces survive a restart; delete the folder after changing the project
SEG="$OUT/seg_${NAME%.mp4}"; mkdir -p "$SEG"; cd "$P"; : > "$SEG/list.txt"; s=0; i=0
while [ $s -lt $END ]; do e=$((s+300)); x=$e; [ $e -ge $END ] && { e=$END; x=$D; }
  echo "piece $i: $s-$x s $(date +%H:%M)"
  [ -f "$SEG/p$i.done" ] || npx hyperframes render . -o "$SEG/p$i.mp4" --start $s --end $x --quality delivery --skill=hyperframes > "$SEG/p$i.log" 2>&1 || { echo "piece $i failed"; tail -5 "$SEG/p$i.log"; exit 1; }
  : > "$SEG/p$i.done"
  echo "file 'p$i.mp4'" >> "$SEG/list.txt"; s=$e; i=$((i+1)); done
cd "$SEG"; ffmpeg -v error -y -f concat -safe 0 -i list.txt -i "$WAV" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$OUT/$NAME"
cd "$OUT"; rm -rf "$SEG" || echo "note: could not remove $SEG (in use)"
ffmpeg -i "$NAME" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+I:|^\s+Peak:"
ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate,nb_frames -of compact "$NAME"
echo RENDER_DONE
