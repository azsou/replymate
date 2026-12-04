from pathlib import Path
import hashlib,json,zipfile
p=Path(__file__).resolve().parent; expected=json.loads((p/'sha256.json').read_text());actual={f.relative_to(p).as_posix():hashlib.sha256(f.read_bytes()).hexdigest() for f in [*(p/'ext').rglob('*'),*p.glob('*.cjs')] if f.is_file()};assert actual==expected;assert len([k for k in actual if k.startswith('ext/')])==57;assert len(actual)==99;assert json.loads((p/'ext/manifest.json').read_text())['version']=='0.1.67';out=Path('/tmp/replymate-ci-0.1.67.zip');z=zipfile.ZipFile(out,'w');
for n in sorted(k[4:] for k in actual if k.startswith('ext/')): z.writestr(zipfile.ZipInfo(n,(2026,1,1,0,0,0)),(p/'ext'/n).read_bytes())
z.close()
with zipfile.ZipFile(out) as z: assert {n:hashlib.sha256(z.read(n)).hexdigest() for n in z.namelist()}=={k[4:]:v for k,v in expected.items() if k.startswith('ext/')}
print('PASS: source, tests and rebuilt ZIP entries match reference bytes')
