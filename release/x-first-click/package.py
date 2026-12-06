"""Package the X-only precheck from a previously built 0.1.105 ext tree."""
from pathlib import Path
import json,sys,hashlib,zipfile
src,out=map(Path,sys.argv[1:]);here=Path(__file__).resolve().parent.parent/'x-choice'
names='current.html current.js library-copy.js library-core.js library-export.js library-summary.js library-tabs.js library-view.js library-worker.js library.html library.js logic.js panel.js quality.js reply-core.js request-preview.js'.split()
files={n:(src/n).read_bytes() for n in names};m=json.loads((src/'manifest.json').read_bytes());assert m['version']=='0.1.105' and set(m['permissions'])=={'activeTab','scripting'} and not m.get('host_permissions') and not m.get('content_scripts') and m['optional_host_permissions']==['https://discovery-api.intern-ai.org.cn/*'];m['name']='ReplyMate · X 内测';m['version_name']='0.1.105 X-only precheck 1';files['manifest.json']=(json.dumps(m,ensure_ascii=False,indent=2)+'\n').encode();files.update({n:(here.parent/'x-only'/n).read_bytes() for n in ('popup.html','popup.js')});assert len(files)==19
files.update({n:(here/n).read_bytes() for n in ('current.html','current.js','reply-core.js','panel.js')});files['panel.js']=(here.parent/'x-first-click'/'panel.js').read_bytes();m['version_name']='0.1.105 X provider choice RC2';m['description']='主动核对 X 正文，选择接收方生成回复草稿，不发布。';m['optional_host_permissions'].append('https://apihub.agnes-ai.com/*');m['content_security_policy']['extension_pages']+=' https://apihub.agnes-ai.com';files['manifest.json']=(json.dumps(m,ensure_ascii=False,indent=2)+'\n').encode()
# Keep the tested RC2 behavior, add a replaceable store/toolbar icon.
icon=(Path(__file__).resolve().parent/'replymate128.png').read_bytes()
assert hashlib.sha256(icon).hexdigest()=='5e79ed32bd61604224c7f82f0c283d999159e7ab45e004f4f2a9875f3cf8098c' and icon[:8]==bytes.fromhex('89504e470d0a1a0a') and icon[16:24]==bytes.fromhex('0000008000000080')
files['replymate128.png']=icon
m['icons']={'128':'replymate128.png'};m['action']['default_icon']={'128':'replymate128.png'};m['version_name']='0.1.105 X RC3'
files['manifest.json']=(json.dumps(m,ensure_ascii=False,indent=2)+'\n').encode()
old='不记录浏览、模型返回或剪贴板。关闭只停止新增，不删除已有记录。';new='不自动保存浏览记录、模型回复或剪贴板内容。开启后，只保存你主动收藏的候选及其来源帖标识。关闭只停止新增，不删除已有记录。'
text=files['library.html'].decode();assert text.count(old)==1;files['library.html']=text.replace(old,new).encode()
assert len(files)==20
with zipfile.ZipFile(out,'w') as z:
 for n,b in sorted(files.items()):z.writestr(zipfile.ZipInfo(n,(2026,1,1,0,0,0)),b,compress_type=zipfile.ZIP_DEFLATED)
h=hashlib.sha256(out.read_bytes()).hexdigest();print(h,out)
assert h=='3ede3d80b24239e2eda727b1d94b44fede262781d104da34576d3d8496f0441f'
