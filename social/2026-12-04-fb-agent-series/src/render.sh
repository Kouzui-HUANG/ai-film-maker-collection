#!/bin/zsh
# usage: render.sh name  → name.png (1080×1350)
cd "${0:A:h}"
for n in "$@"; do
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1080,1350 --virtual-time-budget=8000 \
  --screenshot="$PWD/$n.png" "file://$PWD/$n.html" >/dev/null 2>&1
echo "$n: $(sips -g pixelWidth -g pixelHeight $n.png 2>/dev/null | awk '/pixel/{printf $2" "}')"
done
