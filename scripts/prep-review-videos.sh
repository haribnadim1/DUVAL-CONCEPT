#!/usr/bin/env bash
# Turn raw review videos into small web files for the reviews lounge.
#   scripts/prep-review-videos.sh "<folder with raw videos>"
# Each video becomes public/reviews/v/NN.mp4 (540 wide, H.264, sound kept) and NN.jpg (a still for the card).
# Files are numbered in name order, so rename the raw files 01-..., 02-... to set the order.
# Then add one entry per video to src/reviews/videos.js.
set -euo pipefail
IN="${1:?usage: $0 <folder with raw videos>}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/public/reviews/v"
mkdir -p "$OUT"
n=0
while IFS= read -r -d '' f; do
  n=$((n + 1)); id=$(printf '%02d' "$n")
  echo "$id  <-  $(basename "$f")"
  # 540 wide: the cards never show wider than about 520 px (taller videos stay 9:16), web-friendly MP4 that starts playing before it has fully loaded.
  ffmpeg -nostdin -loglevel error -y -i "$f" \
    -vf "scale='min(540,iw)':-2:flags=lanczos,fps=30" \
    -c:v libx264 -preset slow -crf 28 -profile:v high -pix_fmt yuv420p \
    -c:a aac -b:a 96k -ac 2 -movflags +faststart "$OUT/$id.mp4"
  # Still for the card: a frame one second in (skips black first frames).
  ffmpeg -nostdin -loglevel error -y -ss 1 -i "$OUT/$id.mp4" -frames:v 1 -vf "scale=480:-2" -q:v 4 "$OUT/$id.jpg"
  printf '      %s.mp4  %s\n' "$id" "$(du -h "$OUT/$id.mp4" | cut -f1)"
done < <(find "$IN" -maxdepth 1 -type f \( -iname '*.mp4' -o -iname '*.mov' -o -iname '*.m4v' -o -iname '*.webm' \) -print0 | sort -z)
[ "$n" -gt 0 ] || { echo "No videos found in $IN"; exit 1; }
echo "Done: $n videos in public/reviews/v/. Now list them in src/reviews/videos.js."
