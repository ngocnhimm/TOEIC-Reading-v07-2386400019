const links=[
[1,2,892,633,376,44,'Đăng nhập'],
[2,7,335,274,190,44,'Thống kê kết quả'],[2,4,540,274,152,44,'Import đề thi'],
[3,4,1234,117,166,44,'Import Word'],[4,5,1002,460,365,44,'Import đề thi'],
[5,8,847,871,164,44,'Lưu thay đổi'],[8,5,1063,110,190,44,'Chỉnh sửa câu hỏi'],[8,6,1270,110,130,44,'Xuất bản'],
[6,8,633,563,92,44,'Hủy'],[6,3,740,563,211,44,'Xác nhận xuất bản']]
for(const a of [2,3,4,5,7,8]){
  ;[2,3,4,7].forEach((b,i)=>{if(a!==b)links.push([a,b,14,122+i*58,228,48,['Tổng quan','Quản lý đề thi','Import đề thi','Thống kê kết quả'][i]])})
}
for(const a of [2,3]){
  const y=a===2?692:347
  links.push([a,5,314,y,1068,80,'Chỉnh sửa bản nháp'],[a,7,314,y+81,1068,80,'Thống kê đề đã xuất bản'])
}
async function wire(){
 const page=figma.currentPage,frames={},created=[]
 const name='Reading-V2-08-chi-tiet'
 for(let i=1;i<=7;i++){
   const found=page.children.filter(n=>n.type==='FRAME'&&n.name.startsWith('Reading-V2-0'+i+'-'))
   if(found.length!==1||found[0].width!==1440||found[0].height!==960)throw Error('Kiểm tra frame 0'+i+' trên Page 1')
   frames[i]=found[0]
 }
 if(page.children.some(n=>n.name===name))throw Error('Đã có màn hình 08. Dừng để tránh tạo trùng.')
 const modal=frames[6],cover=modal.children.find(n=>Math.abs(n.x)<1&&Math.abs(n.y)<1&&n.width>=1439&&n.height>=959&&n.fills&&Array.isArray(n.fills)&&n.fills.some(f=>f.type==='SOLID'&&f.color.r<0.15&&f.color.g<0.25))
 if(!cover)throw Error('Không xác định được nền hộp thoại. Giữ nguyên thiết kế.')
 try{
   const idx=modal.children.indexOf(cover),detail=modal.clone()
   created.push(detail)
   detail.name=name
   detail.x=Math.max(...page.children.map(n=>n.x+n.width))+80
   detail.y=modal.y
   detail.children.slice(idx).forEach(n=>n.remove())
   frames[8]=detail
   let count=0
   for(const [a,b,x,y,w,h,label] of links){
     const frame=frames[a]
     if(frame.findAll(n=>n.reactions&&n.reactions.length&&n.absoluteBoundingBox).some(n=>{
       const r=n.absoluteBoundingBox
       return r.x<frame.x+x+w&&r.x+r.width>frame.x+x&&r.y<frame.y+y+h&&r.y+r.height>frame.y+y
     }))continue
     const n=figma.createRectangle()
     created.push(n)
     frame.appendChild(n)
     n.name='Prototype / '+label
     n.resize(w,h);n.x=x;n.y=y
     n.fills=[{type:'SOLID',color:{r:1,g:1,b:1},opacity:0}]
     await n.setReactionsAsync([{trigger:{type:'ON_CLICK'},actions:[{type:'NODE',destinationId:frames[b].id,navigation:'NAVIGATE',transition:{type:'DISSOLVE',duration:0.3,easing:{type:'EASE_OUT'}},preserveScrollPosition:false}]}])
     count++
   }
   page.selection=[frames[1]]
   return 'Đã thêm '+count+' liên kết. Chọn Present để thử.'
 }catch(e){created.reverse().forEach(n=>{if(!n.removed)n.remove()});throw e}
}
if(typeof figma!=='undefined')wire().then(s=>figma.closePlugin(s)).catch(e=>figma.closePlugin(String(e)))
if(typeof module!=='undefined')module.exports=links
