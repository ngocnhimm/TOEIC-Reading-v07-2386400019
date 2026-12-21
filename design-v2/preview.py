from pathlib import Path
import base64,json
root=Path(__file__).parent
groups=[]
for path,labels in [
    ('web',['Đăng nhập','Tổng quan','Quản lý đề','Import Word','Chỉnh sửa','Xuất bản','Thống kê']),
    ('mobile',['Đăng nhập','Trang chủ','Danh sách đề','Chi tiết đề','Làm bài','Danh sách câu','Xác nhận nộp','Kết quả','Cá nhân','Lịch sử'])
]:
    files=sorted((root/path).glob('[0-9][0-9]-*.*'))
    assert len(files)==len(labels)
    screens=[]
    for f,t in zip(files,labels):
        mime='svg+xml' if f.suffix=='.svg' else 'png'
        screens.append(dict(name=t,file=f.name,src='data:image/'+mime+';base64,'+base64.b64encode(f.read_bytes()).decode()))
    groups.append(screens)
for f,t in zip(['05-part-6','05-part-7','05-het-gio'],['05B · Part 6','05C · Part 7, sắp hết giờ','05D · Khóa đáp án']):
    path=root/'states'/(f+'.png')
    groups[1].append(dict(name=t,file=path.name,src='data:image/png;base64,'+base64.b64encode(path.read_bytes()).decode()))
html="""<!doctype html>
<html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Reading V2 · Bản thiết kế</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f6ef;color:#103e3c;font:16px -apple-system,BlinkMacSystemFont,Arial,sans-serif}
header{background:#103e3c;color:white;padding:24px 5%;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
h1{margin:0;font-size:24px}h1 span{color:#ffb679}main{width:min(1360px,92%);margin:24px auto}p{color:#536c65;line-height:1.6;font-size:14px}
button,a{border:0;background:white;color:#103e3c;display:inline-block;text-decoration:none;padding:12px 15px;border-radius:12px;cursor:pointer;font:inherit;font-weight:600;font-size:14px}button:hover,a:hover{background:#d2eddc}button[aria-pressed=true]{background:#ffb679}
nav,footer,section{display:flex;gap:7px;flex-wrap:wrap;align-items:center}footer{justify-content:center;margin:14px 0}figure{margin:22px 0 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px}figure.mobile{grid-template-columns:repeat(3,minmax(0,1fr))}
article{min-width:0}article div{display:flex;justify-content:space-between;align-items:center;margin-bottom:9px;gap:8px}
img{display:block;width:100%;border-radius:14px;box-shadow:0 6px 20px #103e3c13}article>button{width:100%;padding:0;border:1px solid #dce5df}dialog{background:#f5f6ef;color:inherit;border:0;border-radius:16px;max-height:97vh;width:max-content;max-width:97vw;padding:14px}
dialog img{width:auto;max-height:78vh;max-width:90vw}dialog::backdrop{background:#092b29cf}#title{padding:0 12px;font-size:14px}
@media(max-width:720px){figure,figure.mobile{grid-template-columns:1fr}header{padding:16px}button,a{font-size:13px}}
</style>
<header><h1>TOEIC Reading <span>V2</span></h1><nav><button id="web">Website giảng viên</button><button id="app">App sinh viên</button></nav></header>
<main><section><h2 id="name"></h2><a target="_blank" rel="noopener" id="target"></a></section><p>Bản xem trước cục bộ với dữ liệu mẫu. Liên kết dẫn đến dự án gốc, chưa xác nhận đồng bộ V2. Chọn một màn hình để phóng to.</p>
<div id="stitch" hidden><button id="copy">Sao chép yêu cầu cho Stitch</button><details><summary>Xem nội dung gửi Stitch</summary><textarea readonly style="width:100%;height:230px"></textarea></details></div><figure></figure></main>
<dialog><img alt=""><footer><button id="prev">←</button><strong id="title"></strong><button id="next">→</button><button id="close">Đóng</button></footer></dialog>
<script>
const groups=DATA, q=s=>document.querySelector(s), dialog=q('dialog')
let list=[],index=0
function view(n){index=(n+list.length)%list.length;const item=list[index];q('dialog img').src=item.src;q('dialog img').alt=item.name;q('#title').textContent=(index+1)+' / '+list.length+' · '+item.name;if(!dialog.open)dialog.showModal()}
function render(app){
 q('#stitch').hidden=!app
 list=groups[app];q('#web').setAttribute('aria-pressed',app===0);q('#app').setAttribute('aria-pressed',app===1)
 q('#name').textContent=app?'10 màn hình Flutter + 3 trạng thái':'07 khung thiết kế web'
 q('#target').href=app?'https://stitch.google.com/projects/14117957600449316232?utm_source=chatgpt.com':'https://www.figma.com/design/MfLNgzYZHEq8lctar2C7ap/TOEIC-Reading-v07-%E2%80%93-Teacher-Web?node-id=0-1'
 q('#target').textContent=app?'Mở dự án Stitch ↗':'Mở file Figma ↗'
 const grid=q('figure');grid.className=app?'mobile':'';grid.replaceChildren()
 list.forEach((s,i)=>{let a=document.createElement('article');a.innerHTML='<div><b>'+(i<10?String(i+1).padStart(2,'0')+' · ':'')+s.name+'</b><a>Tải '+(app?'PNG':'SVG')+'</a></div><button><img></button>';let l=a.querySelector('a');l.download=s.file;l.href=s.src;a.querySelector('img').src=s.src;a.querySelector('img').alt=s.name;a.querySelector('button').onclick=()=>view(i);grid.appendChild(a)})
}
q('#web').onclick=()=>render(0);q('#app').onclick=()=>render(1);q('#close').onclick=()=>dialog.close();q('#prev').onclick=()=>view(index-1);q('#next').onclick=()=>view(index+1)
dialog.onkeydown=e=>{if(e.key==='ArrowLeft')view(index-1);if(e.key==='ArrowRight')view(index+1)}
const field=q('textarea');field.value=PROMPT
q('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(field.value);q('#copy').textContent='Đã sao chép'}catch(e){q('details').open=true;field.focus();field.select();q('#copy').textContent='Nhấn ⌘C để sao chép'}}
render(location.hash==='#mobile'?1:0)
</script></html>"""
(root/'index.html').write_text(html.replace('PROMPT',json.dumps((root/'STITCH.md').read_text().split('## Nội dung để tạo phiên bản mới trong dự án hiện có')[1].strip())).replace('DATA',json.dumps(groups)))
