#!/usr/bin/env bash
# Two-pass loudness mastering to -14 LUFS / -1.5 dBTP, 48 kHz. Usage: bash master.sh in.wav out.wav
set -e
F="highpass=f=70"
J=$(ffmpeg -hide_banner -nostats -i "$1" -af "$F,loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json" -f null - 2>&1 | tail -14)
g(){ echo "$J" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
ffmpeg -hide_banner -loglevel error -y -i "$1" -af "$F,loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset)" -ar 48000 "$2"
ffmpeg -hide_banner -nostats -i "$2" -af ebur128=peak=true -f null - 2>&1 | grep -E " I:|Peak:" | tail -2
