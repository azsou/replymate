"""Build the local collection candidate on top of the reviewed X panel."""
from pathlib import Path
import json, shutil, subprocess, sys, zipfile
here=Path(__file__).resolve().parent;out=Path(sys.argv[1]);subprocess.run([sys.executable,str(here.parent/'0.1.70/build.py'),str(out)],check=True)
for f in (here/'ext').iterdir():shutil.copy2(f,out/'ext'/f.name)
shutil.copy2(here/'library.test.cjs',out/'library.test.cjs');assert json.loads((out/'ext/manifest.json').read_text())['version']=='0.1.71';(out/'ReplyMate-0.1.70.zip').unlink()
with zipfile.ZipFile(out/'ReplyMate-0.1.71.zip','w') as z:
 for f in sorted((out/'ext').rglob('*')):
  if f.is_file():z.writestr(zipfile.ZipInfo(f.relative_to(out/'ext').as_posix(),(2026,1,1,0,0,0)),f.read_bytes())
