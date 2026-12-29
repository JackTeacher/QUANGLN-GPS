"""Generate the data-only update index after rebuilding the local OSM assets."""
import hashlib
import json
from pathlib import Path

root=Path(__file__).resolve().parents[1]/'app/src/main/assets/map'
files=sorted([*root.glob('vn/[aprs][0-9]*.json'), *root.glob('walk_*.json'),root/'traffic.json',root/'signs.json'])
manifest={}
for path in files:
    data=path.read_bytes().replace(b'\r\n', b'\n')
    manifest[path.relative_to(root).as_posix()]=[len(data), hashlib.sha256(data).hexdigest()]
(root/'packages.json').write_text(json.dumps({'schema':1,'files':manifest},indent=1)+'\n',encoding='utf8',newline='\n')
print(len(files),'packaged files')
