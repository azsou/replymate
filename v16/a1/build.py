from pathlib import Path
import json,zipfile,hashlib,sys
here=Path(__file__).resolve().parent;root=here.parents[1]/'extension';f={p.name:p.read_bytes() for p in root.iterdir() if p.is_file()};assert len(f)==20
m=json.loads(f['manifest.json']);m.update(name='ReplyMate · v16 A4 开发预览',version_name='0.1.105 v16 A4 dev',side_panel={'default_path':'panel.html'});assert 'sidePanel' not in m['permissions'];m['permissions'].append('sidePanel');f['manifest.json']=json.dumps(m,ensure_ascii=False,indent=2).encode();tag=b'<script src="popup.js"></script>';assert f['popup.html'].count(tag)==1;f['popup.html']=f['popup.html'].replace(tag,'<button id="workspace" disabled>打开开发侧栏</button>'.encode()+tag+b'<script src="entry.js"></script>');
for n in ['panel.html','workspace.js','entry.js']:f[n]=(here/n).read_bytes()
s=(here/'shell-contract.cjs').read_text();assert s.count('module.exports=')==1;f['contract.js']=('(()=>{'+s.replace('module.exports=','globalThis.RMNav=')+'})();').encode()
# This is a development overlay. Never modify the frozen extension/ tree.
f['current.html']=f['current.html'].replace(b'<script src="current.js">',b'<script src="contract.js"></script><script src="current.js">');assert f['current.html'].count(b'contract.js')==1
old="$('tone').value='自然';";new="let initialTone='自然';try{initialTone=RMNav.settings(JSON.parse(localStorage.getItem('replymate.dev.a1.preferences'))).value.tone}catch{}$('tone').value=initialTone;$('toneStatus').textContent=initialTone+'；本次可改，尚未发送。';";text=f['current.js'].decode();assert text.count(old)==1;f['current.js']=text.replace(old,new).encode()
f['panel.html']=f['panel.html'].replace('开发预览 · A1'.encode(),'开发预览 · A4'.encode());
f['privacy-summary.js']=(here/'privacy-summary.js').read_bytes()
f['library-worker.js']+=b"\nimportScripts('privacy-summary.js');\n"
with zipfile.ZipFile(sys.argv[1],'w') as z:
 for n,b in sorted(f.items()):z.writestr(zipfile.ZipInfo(n,(2026,1,1,0,0,0)),b,compress_type=zipfile.ZIP_DEFLATED)
h=hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest();print(h)
assert h=='a4cec04238c941fac1462892f95f5eee4610317d550099caa2034ed303c25495'
