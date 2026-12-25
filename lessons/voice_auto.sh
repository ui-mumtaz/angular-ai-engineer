#!/bin/bash
# bash voice_auto.sh <lesson dir> <NN>: wait for the word times, check the words, then pace the voice and time the slides
until [ -s $1/audio/qc/l${2}_user_v1.json ]; do sleep 15; done; sleep 3
bash words_check.sh $1 $2; echo "=== build"; bash voice_build.sh $1 $2 </dev/null 2>&1 | tail -25; python -X utf8 lead_times.py $1/video
