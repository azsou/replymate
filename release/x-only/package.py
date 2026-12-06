"""Package the X-only precheck from a previously built 0.1.105 ext tree."""
from pathlib import Path
import json,sys,hashlib,zipfile
src,out=map(Path,sys.argv[1:]);here=Path(__file__).resolve().parent
names='current.html current.js library-copy.js library-core.js library-export.js library-summary.js library-tabs.js library-view.js library-worker.js library.html library.js logic.js panel.js quality.js reply-core.js request-preview.js'.split()
files={n:(src/n).read_bytes() for n in names};m=json.loads((src/'manifest.json').read_bytes());assert m['version']=='0.1.105' and set(m['permissions'])=={'activeTab','scripting'} and not m.get('host_permissions') and not m.get('content_scripts') and m['optional_host_permissions']==['https://discovery-api.intern-ai.org.cn/*'];m['name']='ReplyMate · X 内测';m['version_name']='0.1.105 X-only precheck 1';files['manifest.json']=(json.dumps(m,ensure_ascii=False,indent=2)+'\n').encode();files.update({n:(here/n).read_bytes() for n in ('popup.html','popup.js')});assert len(files)==19
with zipfile.ZipFile(out,'w') as z:
 for n,b in sorted(files.items()):z.writestr(zipfile.ZipInfo(n,(2026,1,1,0,0,0)),b,compress_type=zipfile.ZIP_DEFLATED)
h=hashlib.sha256(out.read_bytes()).hexdigest();print(h,out);assert h=='a141507bc953d5ed55ce7eae061d44fc3f2690e9afdfc9269fc7bff47492d0ba'
