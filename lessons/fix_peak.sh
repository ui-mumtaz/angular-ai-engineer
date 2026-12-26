#!/bin/bash
# Correct a sound peak above -1.5 dB in a finished video. The picture is copied, never re-encoded.
# Usage (from lessons/): bash fix_peak.sh <lesson dir> <finished mp4>
# The default AAC coder adds single spikes; the "fast" coder does not. The export is replaced only if every check passes.
V="$1/video"; F="$2"; S="$V/peak_sound.m4a"; N="$V/peak_fixed.mp4"
ffmpeg -v error -y -i "$V/narration_master.wav" -af "aresample=192000,alimiter=limit=-2.6dB:level=disabled:attack=2:release=50,aresample=48000" -c:a aac -aac_coder fast -b:a 192k -ar 48000 "$S" </dev/null || exit 1
ffmpeg -v error -y -i "$F" -i "$S" -map 0:v -map 1:a -c copy -movflags +faststart "$N" </dev/null || exit 1
T=$(mktemp -d)
ffmpeg -hide_banner -nostats -i "$N" -map 0:a -af ebur128=peak=true -f null - </dev/null 2>&1 | grep -E "^ +(I|Peak):" > "$T/level" &
ffmpeg -v error -i "$F" -map 0:v -c copy -f md5 - </dev/null > "$T/a" &
ffmpeg -v error -i "$N" -map 0:v -c copy -f md5 - </dev/null > "$T/b" &
wait
len() { ffprobe -v error -show_entries stream=codec_type,start_time,duration -of csv=p=0 "$1" </dev/null; }
cat "$T/level"; P=$(awk '/Peak/ {print $2}' "$T/level")
if [ -s "$T/a" ] && cmp -s "$T/a" "$T/b" && [ "$(len "$F")" = "$(len "$N")" ] && awk "BEGIN {exit !($P <= -1.5)}"; then
  mv -f "$N" "$F" && rm -f "$S" && echo "REPLACED: picture identical, lengths equal, peak $P"
else
  echo "NOT REPLACED"; cat "$T/a" "$T/b"; len "$F"; len "$N"
fi
