#!/bin/sh
# Regenera tests/VERSIONES.md y las etiquetas vNNN desde el historial de git
cd "$(dirname "$0")/.."
{ echo "# Registro de versiones"; echo; echo "Cada versión tiene su etiqueta git (vNNN). Para volver atrás, pide \"vuelve a la vNNN\" o, a mano: \`git checkout vNNN -- index.html lab.js sw.js\` y súbelo como versión nueva."; echo; echo "| Versión | Commit | Cambios |"; echo "|---|---|---|"
git log --pretty='%h|%s' -150 | while IFS='|' read h m; do v=$(git show $h:index.html 2>/dev/null | sed -n 's/.*<div id="verv">\(v[0-9]*\)<.*/\1/p' | head -1); [ -n "$v" ] && git tag -f "$v" "$h" >/dev/null 2>&1; echo "| $v | $h | ${m%%;*} |"; done; } > tests/VERSIONES.md
