const fs=require("node:fs")
process.chdir(__dirname)
const art=fs.readFileSync("web/reading-v2.svg","utf8").trim()
const ink='#132f2e',muted='#536c65',paper='#f5f6ef',mint='#e3f4ec',deep='#103e3c',accent='#106958',peach='#ffb679',white='#ffffff',line='#dce5df'
let layer=[],frames=[]
const draw=(type,props)=>layer.push({type,...props})
const box=(x,y,w,h,fill=white,r=15,stroke=null)=>draw('rect',{x,y,w,h,fill,r,stroke})
const text=(x,y,s,size=16,fill=ink,bold=false)=>draw('text',{x,y,s:String(s),size,fill,bold})
const button=(x,y,w,s,fill=accent,fg=white)=>{box(x,y,w,44,fill,11,fill===white?line:null);draw("text",{x:x+w/2,y:y+28,s:s.trim(),size:15,fill:fg,bold:true,center:true})}
const book=(x,y,w)=>draw('book',{x,y,w,h:w*.675})
const panel=(x,y,w,h)=>box(x,y,w,h,white,18,line)
const row=(x,y,w)=>box(x,y,w,1,line,0)
const page=(name)=>{frames.push({name,layers:layer});layer=[]}
const tags=['Tổng quan','Quản lý đề thi','Import đề thi','Thống kê kết quả']
const icons=['layout-dashboard','library-big','file-up','chart-no-axes-column-increasing']
const react=require('../backend/full-stack-fastapi-template-0.12.0/frontend/node_modules/react')
const server=require('../backend/full-stack-fastapi-template-0.12.0/frontend/node_modules/react-dom/server')
const lucide=require('../backend/full-stack-fastapi-template-0.12.0/frontend/node_modules/lucide-react')
function icon(x,y,name,fill=muted,w=22){
 const key=name.split('-').map(p=>p[0].toUpperCase()+p.slice(1)).join('')
 const svg=server.renderToStaticMarkup(react.createElement(lucide[key],{color:fill,size:w,strokeWidth:1.8}))
 draw('icon',{x,y,w,h:w,svg})
}
function shell(active,heading=tags[active]){
 box(0,0,1440,960,paper,0);box(0,0,256,960,deep,0)
 box(24,26,42,42,peach,13);text(38,55,'T',22,deep,true)
 text(80,43,'TOEIC',18,white,true);text(80,64,'Reading',15,'#badbd1')
 row(24,94,208)
 tags.forEach((s,i)=>{
   let y=122+i*58,c=i===active?deep:white
   if(i===active)box(14,y,228,48,'#d8f3df',12)
   icon(29,y+14,icons[i],c,20)
   text(62,y+30,s,16,c,i===active)
 })
 box(22,877,40,40,'#275b52',20);text(30,903,'GV',15,white,true)
 text(74,894,'Ngọc Hiền',16,white,true);text(74,914,'Giảng viên',14,'#badbd1')
 box(256,0,1184,68,white,0);icon(286,24,'panel-left');text(326,41,heading,16,ink,true)
 text(1277,41,'TOEIC Reading',15,muted);row(256,67,1184)
}
const title=(a,b)=>{text(298,133,a,30,ink,true);text(298,165,b,16,muted)}
const status=(x,y,live)=>{box(x,y,112,28,live?mint:'#ffead8',14);text(x+13,y+19,live?'Đã xuất bản':'Bản nháp',14,live?accent:'#994c1b',true)}
function listing(y,full){
  panel(296,y,1104,331)
  if(full){
   box(320,y+22,455,46,white,12,line);icon(335,y+34,'search');text(369,y+51,'Tìm kiếm tên đề thi',15,muted)
   button(795,y+23,194,'Tất cả trạng thái     ⌄',white,ink)
   button(1251,y+23,124,'Làm mới',white,ink)
  }else{
   text(322,y+40,'Đề thi gần đây',21,ink,true);text(322,y+68,'Danh sách đề thi trong hệ thống',15,muted)
  }
  box(314,y+91,1068,49,'#edf3ec',8)
  const xx=[333,548,674,830,1018,1203]
  const names=['Tên đề','Số câu','Thời gian','Ngày tạo','Trạng thái',full?'Thao tác':'']
  names.forEach((s,i)=>text(xx[i],y+122,s,14,muted,true))
  for(let j=0;j<2;j++){
    const yy=y+189+81*j
    text(xx[0],yy,'Reading v07',17,accent,true)
    ;['100','75 phút','21 thg 12, 2026'].forEach((s,i)=>text(xx[i+1],yy,s,15))
    status(xx[4],yy-21,j===1)
    if(full){icon(1203,yy-17,'eye');text(1244,yy,j?'Thống kê':'Chỉnh sửa',15,accent,true)}
    if(j===0)row(326,yy+32,1038)
  }
}
box(0,0,1440,960,paper,0);box(0,0,720,960,deep,0)
text(66,88,'TOEIC',18,'#9addc4',true);text(65,162,'Reading',70,white,true)
text(68,203,'Teacher Examination System',18,'#d0e6de')
book(75,295,570);text(65,885,'Không gian quản lý dành cho giảng viên',17,white)
panel(848,218,464,524);text(892,300,'Đăng nhập giảng viên',29,ink,true)
text(892,341,'Quản lý đề thi và theo dõi kết quả học viên.',15,muted)
;['Email','Mật khẩu'].forEach((s,i)=>{
 const y=397+i*107;text(892,y,s,16,ink,true);box(892,y+15,376,50,white,12,line)
 text(908,y+46,i?'Nhập mật khẩu':'teacher@example.com',16,muted)
})
icon(1226,534,'eye');button(892,633,376,'                            Đăng nhập')
page('01-dang-nhap')
shell(0)
box(296,105,1104,252,deep,22);text(335,157,'TOEIC READING',14,'#9addc4',true)
text(335,209,'Bảng điều khiển giảng viên',36,white,true);text(335,245,'Xin chào, Ngọc Hiền',17,'#d0e6de')
button(335,274,190,'Thống kê kết quả','#26534f');button(540,274,152,'Import đề thi',peach,deep)
book(1010,105,374)
;['Tổng số đề thi','Tổng số câu hỏi','Đề thi nháp','Đề đã xuất bản'].forEach((s,i)=>{
 const x=296+i*280;panel(x,385,264,136);text(x+20,432,s,16,muted)
 text(x+20,490,[2,200,1,1][i],34,ink,true)
 box(x+202,406,40,40,[mint,'#e8ebfc','#ffead8','#e5f2c8'][i],12)
 icon(x+211,415,['clipboard-list','book-open-check','file-clock','file-check'][i],[accent,'#525299','#a54f21','#487025'][i])
})
listing(552,false);page('02-tong-quan')
shell(1);title('Quản lý đề thi','Danh sách đề thi trong hệ thống');button(1234,117,166,'＋  Import Word');listing(207,true);page('03-quan-ly')
shell(2);title('Import đề thi Word','Chọn tệp DOCX, kiểm tra dữ liệu, sau đó xác nhận import.')
panel(296,202,653,639);panel(970,202,430,639)
text(327,250,'1. Tải tệp DOCX',20,ink,true);text(327,281,'Tối đa 20 MB',15,muted)
box(327,309,591,181,'#f5faf6',16,'#85c7af');icon(605,338,'cloud-upload',accent,38)
text(509,410,'Kéo thả tệp DOCX vào đây',18,ink,true);text(584,450,'Chọn tệp',16,accent,true)
text(330,554,'2386400019_Reading_v07.docx',16,ink,true);button(743,522,175,'Kiểm tra dữ liệu',white,ink)
box(327,602,591,191,mint,14);text(351,645,'Định dạng Word Tags hợp lệ',18,accent,true)
text(351,681,'Tên đề thi   Reading v07',16)
;['100 câu','400 lựa chọn','19 đoạn văn','15 ảnh'].forEach((s,i)=>text(351+139*i,748,s,15,accent,true))
text(1002,250,'2. Kết quả kiểm tra',20,ink,true)
text(1002,286,'Kiểm tra tệp trước khi tạo đề thi nháp.',15,muted)
box(1002,316,365,112,'#fff1dd',12)
text(1023,355,'Đã tồn tại đề cùng tên.',16,'#994c1b',true);text(1023,390,'Kiểm tra trước khi tạo thêm bản nháp.',15,'#994c1b')
button(1002,460,365,'                           Import đề thi')
page('04-import')
function question(edit){
 shell(1,'Chi tiết đề thi');title('Reading v07','Mã đề 4    ·    100 câu hỏi    ·    75 phút')
 status(929,119,false)
 if(!edit){button(1063,110,190,'Chỉnh sửa câu hỏi',white,ink);button(1270,110,130,'Xuất bản')}
 panel(296,197,1104,210);text(321,243,'Danh sách câu hỏi',20,ink,true)
 text(722,242,'Tất cả',15,muted);text(826,242,'Part 5  ·  30 câu',15,accent,true)
 text(1014,242,'Part 6  ·  16 câu',15,muted);text(1208,242,'Part 7  ·  54 câu',15,muted)
 for(let j=0;j<30;j++){let x=321+70*(j%15),y=271+54*Math.floor(j/15);box(x,y,60,41,j?white:accent,9,line);text(x+15,y+27,j+101,16,j?ink:white,true)}
 panel(296,428,747,508);panel(1066,428,334,216)
 text(324,469,edit?'Đang chỉnh sửa câu 101':'Part 5   /   Câu 101',16,accent,true)
 text(324,515,'If ------- are not satisfied with an item, return it for a full refund',19,ink,true)
 text(324,544,'within 30 days of purchase.',19,ink,true)
 ;['you','your','yours','yourself'].forEach((s,i)=>{const y=572+54*i;box(324,y,689,44,i?white:mint,9,line);text(340,y+28,'ABCD'[i],16,accent,true);text(384,y+28,s,16);if(!i)text(872,y+28,'Đáp án đúng',15,accent,true)})
 text(326,820,'Gợi ý',15,muted,true);text(326,850,'Chú ý chủ ngữ của động từ “are”.',15)
 if(edit)button(847,871,164,'Lưu thay đổi')
 text(1092,478,'Part 5',15,accent,true);text(1092,516,'Câu 101',23,ink,true)
 button(1092,550,126,'‹   Trước',white,muted);button(1233,550,134,'Tiếp theo  ›',white,ink)
}
question(true);page('05-chinh-sua')
question(false);box(0,0,1440,960,'#10292777',0);panel(450,309,540,337)
text(488,371,'Xác nhận xuất bản đề thi',24,ink,true);text(488,418,'Reading v07   ·   100 câu hỏi   ·   75 phút',17)
text(488,468,'Sinh viên có thể bắt đầu thi sau khi xuất bản.',16,muted)
text(488,500,'Đề đã xuất bản sẽ được khóa chỉnh sửa.',16,muted)
button(633,563,92,'Hủy',white,ink);button(740,563,211,'Xác nhận xuất bản')
page('06-xuat-ban')
shell(3);title('Thống kê kết quả thi','Chọn đề đã xuất bản để xem kết quả các bài đã nộp.')
panel(296,207,346,271);text(322,248,'Đã xuất bản (2)',16,muted,true)
box(310,270,318,80,mint,12)
;[4,1].forEach((s,i)=>{text(330,303+i*87,'Reading v07',18,i?ink:accent,true);text(330,329+i*87,'Mã đề '+s+'  ·  100 câu',14,muted);icon(584,299+i*87,'chevron-right')})
panel(668,207,732,701);text(699,257,'Reading v07 · Mã đề 4',22,ink,true);button(1223,226,145,'Xem đề thi',white,ink)
;['Lượt đã nộp','Điểm trung bình'].forEach((s,i)=>{const x=699+i*345;box(x,294,325,104,i?mint:paper,13);text(x+20,331,s,15,muted);text(x+20,377,i?'76,5%':'32',30,i?accent:ink,true)})
text(699,443,'Top 10 câu sai nhiều nhất',20,ink,true);text(699,473,'Tính theo lượt trả lời sai, bỏ qua câu để trống.',15,muted)
;[25,21,18,17,15,13,11,10,8,6].forEach((n,i)=>{
 const y=510+i*32;text(699,y,'Câu '+[179,152,171,138,194,127,164,122,186,133][i],15,ink,true)
 box(797,y-11,448,10,'#edf3ec',5);box(797,y-11,n*14,10,accent,5);text(1262,y,n+' lượt sai',15,muted)
})
row(699,834,670);text(699,874,'Tự cập nhật mỗi 30 giây',14,muted);button(1245,847,124,'Làm mới',white,ink)
page('07-thong-ke')
function svg(n){
 const {type,x,y,w,h,fill}=n
 if(type==='rect')return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${n.r}" fill="${fill}" stroke="${n.stroke||'none'}"/>`
 if(type==='text')return `<text text-anchor="${n.center?"middle":"start"}" x="${x}" y="${y}" font-family="Arial, sans-serif" font-size="${n.size}" font-weight="${n.bold?700:400}" fill="${fill}">${n.s.replaceAll('&','&amp;')}</text>`
 return (n.svg||art).replace('<svg ',`<svg x="${x}" y="${y}" width="${w}" height="${h}" `).replace(/(viewBox="0 0 24 24"[^>]*?)>/,'$1>').replace(/(width="22" height="22" |width="20" height="20" |width="38" height="38" )viewBox=/,'viewBox=')
}
for(const f of frames)fs.writeFileSync('web/'+f.name+'.svg','<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="960" viewBox="0 0 1440 960">'+f.layers.map(svg).join('')+'</svg>')

// Also emit a local plugin entry point so Figma text remains editable.
async function placeScreens(figma, frames, art) {
  const page=figma.currentPage
  const normal={family:"Inter",style:"Regular"}
  const bold={family:"Inter",style:"Bold"}
  const key="reading-v2-teacher"
  if (figma.fileKey && figma.fileKey!=="MfLNgzYZHEq8lctar2C7ap") {
    figma.closePlugin("Hãy mở đúng file Teacher Web đã chọn.")
    return
  }
  const previous=page.children.filter(n=>n.getPluginData(key)==="v2")
  if(previous.length){
    figma.viewport.scrollAndZoomIntoView(previous)
    figma.closePlugin("Trang đã có khung V2. Giữ nguyên các chỉnh sửa hiện tại.")
    return
  }
  const paint=hex=>[{
    type:"SOLID",
    color:{r:parseInt(hex.slice(1,3),16)/255,g:parseInt(hex.slice(3,5),16)/255,b:parseInt(hex.slice(5,7),16)/255},
    opacity:hex.length===9?parseInt(hex.slice(7),16)/255:1
  }]
  await Promise.all([figma.loadFontAsync(normal),figma.loadFontAsync(bold)])
  const left=page.children.reduce((v,n)=>Math.max(v,n.x+n.width+180),0)
  const result=[]
  for (let i=0;i<frames.length;i++){
    const source=frames[i]
    const frame=figma.createFrame()
    frame.name="Reading V2 / "+source.name
    frame.resize(1440,960)
    frame.x=left+(i%3)*1560
    frame.y=Math.floor(i/3)*1080
    result.push(frame)
    for (const layer of source.layers){
      let node
      if(layer.type==="text"){
        node=figma.createText()
        node.fontName=layer.bold?bold:normal
        node.fontSize=layer.size
        node.characters=layer.s.trim()
        node.fills=paint(layer.fill)
      } else if(layer.type==="rect"){
        node=figma.createRectangle()
        node.resize(layer.w,layer.h)
        node.fills=paint(layer.fill)
        node.cornerRadius=layer.r
        if(layer.stroke)node.strokes=paint(layer.stroke)
      } else {
        node=figma.createNodeFromSvg(layer.svg||art)
        node.resize(layer.w,layer.h)
      }
      frame.appendChild(node)
      node.x=layer.x-(layer.center?node.width/2:0)
      node.y=layer.y-(layer.type==="text"?layer.size:0)
    }
  }
  for(const frame of result)frame.setPluginData(key,"v2")
  page.selection=result
  figma.viewport.scrollAndZoomIntoView(result)
  figma.closePlugin("Đã thêm 7 khung Reading V2.")
}
fs.writeFileSync('figma-code.js','('+placeScreens.toString()+')(figma,'+JSON.stringify(frames)+','+JSON.stringify(art)+').catch(e=>figma.closePlugin(String(e)))')
