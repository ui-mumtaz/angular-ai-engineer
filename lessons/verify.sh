#!/bin/bash
# Check a finished video: streams, length, loudness, long silences, 24 sample frames. Usage: bash verify.sh <mp4> <sheet dir>
F=$1; S=$2; mkdir -p "$S"
ffprobe -v error -show_entries stream=codec_type,width,height,r_frame_rate,duration -of csv=p=0 "$F" </dev/null
ffmpeg -hide_banner -nostats -i "$F" -vn -af "silencedetect=n=-45dB:d=0.9,ebur128=peak=true:framelog=quiet" -f null - </dev/null 2>&1 | grep -E "silence_end|I:|Peak:"
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$F" </dev/null | cut -d. -f1); i=0
for t in 1 6 14 60 120 180 240 299 300.3 360 420 480 540 599 600.3 660 720 780 840 899 900.3 960 $((D-40)) $((D-4)); do ffmpeg -v error -y -ss $t -i "$F" -frames:v 1 -vf scale=640:-1 "$S/$(printf %02d $i).png" </dev/null; i=$((i+1)); done
ffmpeg -v error -y -i "$S/%02d.png" -vf tile=4x6 -frames:v 1 "$S/sheet.png" </dev/null
