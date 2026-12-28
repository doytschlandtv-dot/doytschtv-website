#!/bin/sh
# Mischt Stimme (rund -20 LUFS) und Musik: vorrat_ton.sh <stimme.mp3> <dauer_s> <aus.wav> [ausblende_s, Standard 1.8]
cd "$(dirname "$0")"; d=$2; a=${4:-1.8}; f=$(echo "$d-$a"|bc)
I=$(ffmpeg -hide_banner -nostats -i "$1" -af ebur128=framelog=quiet -f null - 2>&1 | awk '/I:/{print $2;exit}'); G=$(echo "-23-($I)"|bc)
ffmpeg -y -loglevel error -i "$1" -stream_loop -1 -i audio/clear-signal.mp3 -filter_complex "[0:a]aresample=48000,volume=${G}dB,adelay=400,apad=whole_dur=$d,asplit[v][k];[1:a]aresample=48000,pan=mono|c0=.5*c0+.5*c1,volume=0.16,atrim=0:$d,afade=t=in:d=0.4,afade=t=out:st=$f:d=$a[m];[m][k]sidechaincompress=threshold=0.02:ratio=10:attack=15:release=400[u];[v][u]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.8:level=false,pan=stereo|c0=c0|c1=c0[o]" -map "[o]" -t "$d" -c:a pcm_s16le "$3"
