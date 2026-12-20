"""Prepare official, checksum-pinned assets; user media is never involved."""
from pathlib import Path
import hashlib,io,json,tarfile,urllib.request
ROOT=Path(__file__).resolve().parents[1];DEST=ROOT/'dist/assets';EXPECTED=json.loads((ROOT/'checks/assets.sha256.json').read_text())
def install(name,data):
 if hashlib.sha256(data).hexdigest()!=EXPECTED[name]:raise ValueError('Checksum mismatch: '+name)
 p=DEST/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data)
def valid(name):
 p=DEST/name
 return p.is_file() and hashlib.sha256(p.read_bytes()).hexdigest()==EXPECTED[name]
needed={n for n in EXPECTED if not n.endswith('.task') and not valid(n)}
if needed:
 with urllib.request.urlopen('https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-0.10.22-rc.20250304.tgz',timeout=90) as r:data=r.read()
 with tarfile.open(fileobj=io.BytesIO(data),mode='r:gz') as archive:
  for name in needed:
   with archive.extractfile('package/'+name) as f:install(name,f.read())
models={'face_landmarker.task':'face_landmarker/face_landmarker','pose_landmarker_lite.task':'pose_landmarker/pose_landmarker_lite'}
for name,model in models.items():
 if not valid(name):
  with urllib.request.urlopen(f'https://storage.googleapis.com/mediapipe-models/{model}/float16/latest/{name}',timeout=90) as r:install(name,r.read())
print('Verified',len(EXPECTED),'official assets; no API keys required.')
