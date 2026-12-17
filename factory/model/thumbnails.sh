#!/bin/sh
set -eu
folder=public
if [ "${ULTRA:-}" = 1 ]; then folder=public/ultra; fi
mkdir -p "$folder/thumb"
for file in "$folder"/stills/*.webp; do
  ffmpeg -hide_banner -loglevel error -y -i "$file" -vf scale=144:108 -quality 78 "$folder/thumb/${file##*/}"
done
