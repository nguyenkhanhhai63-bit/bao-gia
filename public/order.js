const orderCart = (()=>{try{const a=JSON.parse(localStorage.getItem('ps-order-cart-v1')||'[]');return new Map(a.filter(x=>x&&typeof x.key==='string'&&Number.isInteger(x.qty)&&x.qty>0).map(x=>[x.key,x]));}catch{return new Map()}})();
const orderDialog=document.getElementById('orderDialog');
const orderRows=document.getElementById('orderRows');
const orderMessage=document.getElementById('orderMessage');
function orderKey(m,s,c){return itemKey(m,s,c)}
function orderAdd(m,s,c,p){const key=orderKey(m,s,c),old=orderCart.get(key);orderCart.set(key,{key,model:m,storage:s,color:c,price:parsePrice(p),qty:(old?.qty||0)+1});orderUpdate();}
function formatOrderMessage(items){
 const groups=new Map();
 for(const x of items){
  const model=x.model.trim(), storage=x.storage.trim(), color=x.color.trim();
  const key=JSON.stringify([model,storage]);
  if(!groups.has(key))groups.set(key,{model,storage,colors:new Map()});
  const colors=groups.get(key).colors;
  colors.set(color,(colors.get(color)||0)+x.qty);
 }
 return [...groups.values()].map(g=>`${g.model} ${g.storage}: ${[...g.colors].map(([c,q])=>`${c} ${q}`).join(', ')}`).join('\n');
}
function orderUpdate(){
 try{localStorage.setItem('ps-order-cart-v1',JSON.stringify([...orderCart.values()]));}catch{document.getElementById('orderStatus').textContent='Không lưu được giỏ trên trình duyệt.';}
 const items=[...orderCart.values()],count=items.reduce((a,x)=>a+x.qty,0);
 document.getElementById('orderCount').textContent=count;
 document.getElementById('orderTotal').textContent=count+' máy · '+formatPrice(items.reduce((a,x)=>a+x.qty*x.price,0))+' (đơn vị bảng giá)';
 orderMessage.value=formatOrderMessage(items);
 document.getElementById('orderCopy').disabled=!count;
 document.querySelectorAll('.order-stepper').forEach(syncOrderStepper);
 orderRows.replaceChildren();
 for(const x of items){const row=document.createElement('div');row.className='order-row';const info=document.createElement('div');const name=document.createElement('strong');name.textContent=x.model;const detail=document.createElement('small');detail.textContent=x.storage+' · '+x.color+' · '+formatPrice(x.price);info.append(name,detail);const controls=document.createElement('div');controls.className='order-controls';for(const [label,delta] of [['−',-1],['+',1],['Xóa',0]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{if(!delta||x.qty+delta<=0)orderCart.delete(x.key);else x.qty+=delta;orderUpdate()};if(delta===1){const n=document.createElement('span');n.textContent=x.qty;controls.append(n)}controls.append(b)}row.append(info,controls);orderRows.append(row)}
 if(!count)orderRows.textContent='Chưa chọn máy. Bấm + Order trên bảng giá.';
}
function syncOrderStepper(w){
 const q=orderCart.get(w.dataset.key)?.qty||0;
 w.querySelector('.order-minus').disabled=!q;
 w.querySelector('.order-qty').textContent=q;
 w.classList.toggle('selected',!!q);
}
function makeOrderButton(model,storage,color,price){
 const w=document.createElement('div');w.className='order-stepper';w.dataset.key=orderKey(model,storage,color);
 const minus=document.createElement('button'),plus=document.createElement('button'),n=document.createElement('span');
 minus.type=plus.type='button';minus.className='order-minus';plus.className='order-plus';n.className='order-qty';
 minus.textContent='−';plus.textContent='+';minus.setAttribute('aria-label','Giảm số lượng Order');plus.setAttribute('aria-label','Tăng số lượng Order');n.setAttribute('aria-label','Số lượng Order');
 minus.onclick=e=>{e.stopPropagation();const x=orderCart.get(w.dataset.key);if(!x)return;if(x.qty<=1)orderCart.delete(x.key);else x.qty--;orderUpdate();};
 plus.onclick=e=>{e.stopPropagation();orderAdd(model,storage,color,price);};
 w.addEventListener('click',e=>e.stopPropagation());w.addEventListener('keydown',e=>e.stopPropagation());w.append(minus,n,plus);syncOrderStepper(w);return w;
}
document.getElementById('orderOpen').onclick=()=>{orderUpdate();orderDialog.showModal()};
document.getElementById('orderClose').onclick=()=>orderDialog.close();
document.getElementById('orderClear').onclick=()=>{if(orderCart.size&&confirm('Xóa toàn bộ giỏ Order?')){orderCart.clear();orderUpdate()}};
document.getElementById('orderCopy').onclick=async()=>{const status=document.getElementById('orderStatus');try{await navigator.clipboard.writeText(orderMessage.value);status.textContent='Đã sao chép. Dán vào Telegram để gửi nguồn.'}catch{orderMessage.focus();orderMessage.select();status.textContent='Hãy sao chép nội dung đã chọn thủ công.'}};
orderUpdate();
if(ALL_PRODUCTS.length)applyFilters();
