set -e
npx vite build --base=./
python3 - <<'PY'
import pathlib,re
p=pathlib.Path('dist/index.html')
s=re.sub('<script[^>]*></script>','',p.read_text())
js=next(p.parent.glob('assets/*.js')).read_text().replace('</script','<\\/script')
p.write_text(s.replace('</html>','<script>'+js+'</script></html>'))
PY

mkdir -p docs
cp dist/index.html docs/index.html
