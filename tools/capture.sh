#!/usr/bin/env bash
# Takes the four screenshots listed in shots.json with headless Chrome, all at once, unedited.
#   node serve.ts --port 8123 &  then  tools/capture.sh [port] [folder]
# CHROME names the browser; the default is Windows Chrome seen from WSL.
set -u
cd "$(dirname "$0")/.."
port=${1:-8080}; folder=${2:-screenshots}
chrome=${CHROME:-/mnt/c/Program Files/Google/Chrome/Application/chrome.exe}
mkdir -p "$folder"
target=$(wslpath -w "$(realpath "$folder")")

take() {
  local file=$1 query=$2 profile="C:\\Windows\\Temp\\saltwind-shot-$1"
  rm -f "$folder/$file"
  timeout 80 "$chrome" --headless=new --hide-scrollbars --user-data-dir="$profile" --window-size=1280,720 --force-device-scale-factor=1 \
    --use-angle=swiftshader --enable-unsafe-swiftshader --virtual-time-budget=15000 --screenshot="$target\\$file" "http://127.0.0.1:$port/$query" >/dev/null 2>&1
  echo "$file $(stat -c %s "$folder/$file" 2>/dev/null || echo missing) bytes"
}

while read -r file query; do take "$file" "$query" & done < <(sed -nE 's/.*"name": "([^"]+)", "query": "([^"]+)".*/\1 \2/p' shots.json)
wait
