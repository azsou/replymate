"""Build the undo and tone candidate on top of the reviewed library."""
from pathlib import Path
import json, shutil, subprocess, sys, zipfile
here=Path(__file__).resolve().parent;out=Path(sys.argv[1]);subprocess.run([sys.executable,str(here.parent/'0.1.78/build.py'),str(out)],check=True)
for f in (here/'ext').iterdir():shutil.copy2(f,out/'ext'/f.name)
for f in here.glob('*.test.cjs'):shutil.copy2(f,out/f.name)
assert json.loads((out/'ext/manifest.json').read_text())['version']=='0.1.79';(out/'ReplyMate-0.1.78.zip').unlink()
with zipfile.ZipFile(out/'ReplyMate-0.1.79.zip','w') as z:
 for f in sorted((out/'ext').rglob('*')):
  if f.is_file():z.writestr(zipfile.ZipInfo(f.relative_to(out/'ext').as_posix(),(2026,1,1,0,0,0)),f.read_bytes())
