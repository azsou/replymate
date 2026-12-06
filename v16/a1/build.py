from pathlib import Path
import json,zipfile,hashlib,sys
here=Path(__file__).resolve().parent;root=here.parents[1]/'extension';f={p.name:p.read_bytes() for p in root.iterdir() if p.is_file()};assert len(f)==20
m=json.loads(f['manifest.json']);m.update(name='ReplyMate · v16 A1 开发预览',version_name='0.1.105 v16 A1 dev',side_panel={'default_path':'panel.html'});assert 'sidePanel' not in m['permissions'];m['permissions'].append('sidePanel');f['manifest.json']=json.dumps(m,ensure_ascii=False,indent=2).encode();tag=b'<script src="popup.js"></script>';assert f['popup.html'].count(tag)==1;f['popup.html']=f['popup.html'].replace(tag,'<button id="workspace" disabled>打开开发侧栏</button>'.encode()+tag+b'<script src="entry.js"></script>');
for n in ['panel.html','workspace.js','entry.js']:f[n]=(here/n).read_bytes()
s=(here/'shell-contract.cjs').read_text();assert s.count('module.exports=')==1;f['contract.js']=('(()=>{'+s.replace('module.exports=','globalThis.RMNav=')+'})();').encode()
with zipfile.ZipFile(sys.argv[1],'w') as z:
 for n,b in sorted(f.items()):z.writestr(zipfile.ZipInfo(n,(2026,1,1,0,0,0)),b,compress_type=zipfile.ZIP_DEFLATED)
h=hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest();print(h)
assert h=='55bc998f9184654f7dd436d9bf23e60aaa9107e6c47f3d0aa269290c368e88d7'
