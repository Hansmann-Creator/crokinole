#!/usr/bin/env bash
# Baut die Webseite nach $1: index.html vorn, dazu für die letzten Commits je ein Ordner s/<commit>/ mit allen Spieldateien.
# Die älteren Ordner bleiben, damit ein gerade laufendes Spiel seine Figuren noch nachladen kann.
set -euo pipefail
ziel=$1; stand=$(git rev-parse HEAD); wann=$(git show -s --format=%cI HEAD)
mkdir -p "$ziel/s"
for c in $(git rev-list -n 6 HEAD); do
  mkdir -p "$ziel/s/$c"
  git archive "$c" | tar -x -C "$ziel/s/$c" --exclude=.github --exclude=werkstatt --exclude=README.md
done
cp -r "$ziel/s/$stand/ui" "$ziel/ui"            # Symbole und Manifest brauchen eine Adresse, die bleibt
cp "$ziel/s/$stand/manifest.json" "$ziel/"
sed -e "s|<html lang=\"de\">|<html lang=\"de\" data-stand=\"$stand\" data-wann=\"$wann\">|" \
    -e "s|<meta charset=\"utf-8\">|<meta charset=\"utf-8\"><base href=\"s/$stand/\">|" \
    -e 's|href="manifest.json"|href="../../manifest.json"|' -e 's|href="ui/app-|href="../../ui/app-|' \
    "$ziel/s/$stand/index.html" > "$ziel/index.html"
grep -q "data-stand=\"$stand\"" "$ziel/index.html" && grep -q "<base href=\"s/$stand/\">" "$ziel/index.html"
echo "{\"stand\":\"$stand\",\"wann\":\"$wann\"}" > "$ziel/stand.json"
touch "$ziel/.nojekyll"
