"""Build an all-in-one local HTML file and a separate static hosting bundle."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import re,base64,json
base=Path(__file__).resolve().parents[1]
out=base/'release'
out.mkdir(exist_ok=True)
def read(name):return (base/name).read_text(encoding='utf-8-sig')
def encode(name):return base64.b64encode((base/name).read_bytes()).decode()
def fileurl(path,mime):return 'data:'+mime+';base64,'+encode(path)
(base/'assets/file-textures.js').write_text('window.localDial='+json.dumps([fileurl('assets/enamel.webp','image/webp'),fileurl('assets/numbers.png','image/png')])+';',encoding='utf8')
html=read('index.html').replace('<head>','<head><meta name="offline" content="true">')
html=html.replace('assets/orbit.svg',fileurl('assets/orbit.svg','image/svg+xml'))
css=read('src/style.css').replace('../assets/Cinzel.ttf',fileurl('assets/Cinzel.ttf','font/ttf'))
html=html.replace('<link rel="stylesheet" href="src/style.css">','<style>'+css+'</style>')
html=html.replace('assets/time.mp3',fileurl('assets/time.mp3','audio/mpeg'))
def script(match):
    text=read(match.group(1))
    for name,mime in [('enamel.webp','image/webp'),('numbers.png','image/png')]:
        text=text.replace('assets/'+name,fileurl('assets/'+name,mime))
    return '<script>\n'+text.replace('</script','<\\/script')+'\n</script>'
html=re.sub(r'<script src="(.*?)"></script>',script,html)
paths=['models/hand.task','vendor/vision_bundle.mjs']+sorted(p.relative_to(base).as_posix() for p in (base/'vendor/wasm').glob('*'))
licenses='\n'.join(read('vendor/'+n) for n in ['MediaPipe-LICENSE.txt','Cinzel-LICENSE.txt'])
html=html.replace('</body>','<script>window.inlineHands='+json.dumps({p:encode(p) for p in paths})+';</script>\n<!--\n'+licenses+'\n-->\n</body>')
(out/'Beyond-2026.html').write_text(html,encoding='utf8')
with ZipFile(out/'Beyond-2026-Pages.zip','w',ZIP_DEFLATED,compresslevel=6) as z:
    for p in sorted(base.rglob('*')):
        a=p.relative_to(base)
        if p.is_file() and a.parts[0] not in ['release','tools','tests','.git','.idea'] and '__pycache__' not in a.parts:
            z.write(p,a.as_posix())
print('Built',out)
