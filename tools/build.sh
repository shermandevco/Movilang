#!/bin/sh
# Збірка стиснутих файлів сайту. Запускати після КОЖНОЇ правки app.js / world.js / pets.js / eco.js / styles*.css:
#   sh tools/build.sh   → *.min.js, app.css, app.min.css; потім підняти ?v= в index.html
set -e
cd "$(dirname "$0")/.."
python3 tools/build_css.py
for f in app world pets eco; do npx --yes esbuild@0.25.0 "$f.js" --minify --charset=utf8 --target=es2019 --log-level=error --outfile="$f.min.js"; done
npx --yes esbuild@0.25.0 app.css --minify --charset=utf8 --log-level=error --outfile=app.min.css
ls -l app.min.js app.min.css
