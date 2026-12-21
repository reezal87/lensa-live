"""Download pinned public inference assets. Never handles user media."""
from pathlib import Path
import urllib.request,json,hashlib,tarfile,io
ROOT=Path(__file__).resolve().parents[1];DEST=ROOT/'dist/assets/auth';DEST.mkdir(parents=True,exist_ok=True)
manifest=json.loads((ROOT/'checks/auth-assets.json').read_text())
def valid(name,info):
 p=DEST/name
 if not p.is_file():return False
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()==info['sha256']
def install(name,data):
 if hashlib.sha256(data).hexdigest()!=manifest[name]['sha256']:raise ValueError('Authenticity asset checksum mismatch: '+name)
 (DEST/name).write_bytes(data)
needed={n for n,i in manifest.items() if not valid(n,i)}
if any(manifest[n]['url'].startswith('npm:') for n in needed):
 data=urllib.request.urlopen('https://registry.npmjs.org/onnxruntime-web/-/onnxruntime-web-1.22.0.tgz',timeout=120).read()
 with tarfile.open(fileobj=io.BytesIO(data),mode='r:gz') as archive:
  for n in needed:
   if manifest[n]['url'].startswith('npm:'):
    with archive.extractfile('package/dist/'+n) as f:install(n,f.read())
for n in needed:
 if not manifest[n]['url'].startswith('npm:'):
  with urllib.request.urlopen(manifest[n]['url'],timeout=240) as r:install(n,r.read())
print('Verified',len(manifest),'authenticity assets; user media is not part of the build.')
