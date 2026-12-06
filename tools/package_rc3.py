"""Package the frozen X RC3 tree. No remote fetches or prior PRs needed."""
from pathlib import Path
import hashlib, sys, zipfile
root=Path(__file__).resolve().parents[1]/'extension';out=Path(sys.argv[1]);names=sorted(root.iterdir());assert len(names)==20 and all(p.is_file() and not p.is_symlink() for p in names)
with zipfile.ZipFile(out,'w') as z:
 for p in names:z.writestr(zipfile.ZipInfo(p.name,(2026,1,1,0,0,0)),p.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
h=hashlib.sha256(out.read_bytes()).hexdigest();print(h,out);assert h=='3ede3d80b24239e2eda727b1d94b44fede262781d104da34576d3d8496f0441f'
