#!/bin/sh
# Turns desktop/icon.svg into desktop/icon.icns with macOS's own tools (AppKit renders the SVG).
# Run it again after changing icon.svg; the .icns is committed so builds do not need this.
set -e
cd "$(dirname "$0")"
tmp=$(mktemp -d)
swift render-icon.swift icon.svg "$tmp/icon.svg.png" 1024
set=$tmp/icon.iconset
mkdir "$set"
for size in 16 32 128 256 512; do
  sips -z $size $size "$tmp/icon.svg.png" --out "$set/icon_${size}x${size}.png" >/dev/null
  double=$((size * 2))
  sips -z $double $double "$tmp/icon.svg.png" --out "$set/icon_${size}x${size}@2x.png" >/dev/null
done
iconutil -c icns "$set" -o icon.icns
rm -rf "$tmp"
echo "✔ desktop/icon.icns"
