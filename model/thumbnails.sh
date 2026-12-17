#!/bin/sh
set -eu
mkdir -p public/thumb
for file in public/stills/*.webp; do
  ffmpeg -hide_banner -loglevel error -y -i "$file" -vf scale=144:108 -quality 78 "public/thumb/${file##*/}"
done
