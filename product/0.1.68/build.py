"""Materialize the candidate from the immutable snapshot into a new directory."""
from pathlib import Path
import json, shutil, sys, zipfile
here=Path(__file__).resolve().parent
base=here.parents[1]/'snapshot/0.1.67'
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=False)
shutil.copytree(base/'ext',out/'ext');shutil.copy2(here/'current.js',out/'ext/current.js');m=out/'ext/manifest.json';old=m.read_text();assert json.loads(old)['version']=='0.1.67';m.write_text(old.replace('"version": "0.1.67"','"version": "0.1.68"'));assert json.loads(m.read_text())['version']=='0.1.68'
for f in [*base.glob('*.cjs'),here/'x-confirmation.test.cjs']:shutil.copy2(f,out/f.name)
with zipfile.ZipFile(out/'ReplyMate-0.1.68.zip','w') as z:
 for f in sorted((out/'ext').rglob('*')):
  if f.is_file():z.writestr(zipfile.ZipInfo(f.relative_to(out/'ext').as_posix(),(2026,1,1,0,0,0)),f.read_bytes())
