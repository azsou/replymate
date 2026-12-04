"""Build UI candidate on the reviewed 0.1.68 overlay."""
from pathlib import Path
import json, shutil, subprocess, sys, zipfile
here=Path(__file__).resolve().parent;out=Path(sys.argv[1]);subprocess.run([sys.executable,str(here.parent/'0.1.68/build.py'),str(out)],check=True)
for n in ['panel.js','logic.js']:shutil.copy2(here/n,out/'ext'/n)
for f in here.glob('*.test.cjs'):shutil.copy2(f,out/f.name)
m=out/'ext/manifest.json';s=m.read_text();assert json.loads(s)['version']=='0.1.68';m.write_text(s.replace('"version": "0.1.68"','"version": "0.1.70"'));assert json.loads(m.read_text())['version']=='0.1.70';(out/'ReplyMate-0.1.68.zip').unlink()
with zipfile.ZipFile(out/'ReplyMate-0.1.70.zip','w') as z:
 for f in sorted((out/'ext').rglob('*')):
  if f.is_file():z.writestr(zipfile.ZipInfo(f.relative_to(out/'ext').as_posix(),(2026,1,1,0,0,0)),f.read_bytes())
