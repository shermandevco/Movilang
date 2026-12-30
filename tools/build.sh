#!/bin/sh
# Збірка стиснутих файлів сайту. Запускати після КОЖНОЇ правки app.js / world.js / pets.js / eco.js / styles*.css:
#   sh tools/build.sh   → *.min.js, app.css, app.min.css; потім підняти ?v= в index.html
set -e
cd "$(dirname "$0")/.."
python3 tools/build_css.py
for f in app world pets eco room play play-fx play-kit play-sig play-acts play-themes play-worlds play-way-tx play-way; do npx --yes esbuild@0.25.0 "$f.js" --minify --charset=utf8 --target=es2019 --log-level=error --outfile="$f.min.js"; done
npx --yes esbuild@0.25.0 app.css --minify --charset=utf8 --log-level=error --outfile=app.min.css
npx --yes esbuild@0.25.0 play.css --minify --charset=utf8 --log-level=error --outfile=play.min.css
ls -l play.min.js play-fx.min.js play-kit.min.js play-sig.min.js play-themes.min.js play-worlds.min.js play-way-tx.min.js play-way.min.js play.min.css app.min.js app.min.css
