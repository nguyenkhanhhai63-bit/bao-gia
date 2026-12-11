const orderCart = (()=>{try{const a=JSON.parse(localStorage.getItem('ps-order-cart-v1')||'[]');return new Map(a.filter(x=>x&&typeof x.key==='string'&&Number.isInteger(x.qty)&&x.qty>0).map(x=>[x.key,x]));}catch{return new Map()}})();
const orderDialog=document.getElementById('orderDialog');
const orderRows=document.getElementById('orderRows');
const orderMessage=document.getElementById('orderMessage');
function orderKey(m,s,c){return itemKey(m,s,c)}
function orderAdd(m,s,c,p){const key=orderKey(m,s,c),old=orderCart.get(key);orderCart.set(key,{key,model:m,storage:s,color:c,price:parsePrice(p),qty:(old?.qty||0)+1});orderUpdate();}
function orderUpdate(){
 try{localStorage.setItem('ps-order-cart-v1',JSON.stringify([...orderCart.values()]));}catch{document.getElementById('orderStatus').textContent='Không lưu được giỏ trên trình duyệt.';}
 const items=[...orderCart.values()],count=items.reduce((a,x)=>a+x.qty,0);
 document.getElementById('orderCount').textContent=count;
 document.getElementById('orderTotal').textContent=count+' máy · '+formatPrice(items.reduce((a,x)=>a+x.qty*x.price,0))+' (đơn vị bảng giá)';
 orderMessage.value=items.map(x=>`${x.model} ${x.storage}: ${x.color} ${x.qty}`).join('\n');
 document.getElementById('orderCopy').disabled=!count;
 document.querySelectorAll('.order-add').forEach(b=>{const q=orderCart.get(b.dataset.key)?.qty||0;b.textContent=q?'Order · '+q:'+ Order';b.classList.toggle('selected',!!q)});
 orderRows.replaceChildren();
 for(const x of items){const row=document.createElement('div');row.className='order-row';const info=document.createElement('div');const name=document.createElement('strong');name.textContent=x.model;const detail=document.createElement('small');detail.textContent=x.storage+' · '+x.color+' · '+formatPrice(x.price);info.append(name,detail);const controls=document.createElement('div');controls.className='order-controls';for(const [label,delta] of [['−',-1],['+',1],['Xóa',0]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{if(!delta||x.qty+delta<=0)orderCart.delete(x.key);else x.qty+=delta;orderUpdate()};if(delta===1){const n=document.createElement('span');n.textContent=x.qty;controls.append(n)}controls.append(b)}row.append(info,controls);orderRows.append(row)}
 if(!count)orderRows.textContent='Chưa chọn máy. Bấm + Order trên bảng giá.';
}
function makeOrderButton(model,storage,color,price){const b=document.createElement('button');b.type='button';b.className='order-add';b.dataset.key=orderKey(model,storage,color);const q=orderCart.get(b.dataset.key)?.qty||0;b.textContent=q?'Order · '+q:'+ Order';b.classList.toggle('selected',!!q);b.addEventListener('click',e=>{e.stopPropagation();orderAdd(model,storage,color,price)});b.addEventListener('keydown',e=>e.stopPropagation());return b;}
document.getElementById('orderOpen').onclick=()=>{orderUpdate();orderDialog.showModal()};
document.getElementById('orderClose').onclick=()=>orderDialog.close();
document.getElementById('orderClear').onclick=()=>{if(orderCart.size&&confirm('Xóa toàn bộ giỏ Order?')){orderCart.clear();orderUpdate()}};
document.getElementById('orderCopy').onclick=async()=>{const status=document.getElementById('orderStatus');try{await navigator.clipboard.writeText(orderMessage.value);status.textContent='Đã sao chép. Dán vào Telegram để gửi nguồn.'}catch{orderMessage.focus();orderMessage.select();status.textContent='Hãy sao chép nội dung đã chọn thủ công.'}};
orderUpdate();
if(ALL_PRODUCTS.length)applyFilters();
