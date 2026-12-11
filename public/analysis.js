const panel=document.getElementById('analysisPanel');
const watchKey='ps-watch-v1';let watch={};try{watch=JSON.parse(localStorage.getItem(watchKey)||'{}')}catch(e){}
const money=n=>formatPrice(n)+' (giá nguồn)';
function stats(key,now,ctx){const rows=ctx.entries.filter(([d,s])=>s.prices[key]!==undefined).map(([d,s])=>({d,p:s.prices[key]}));const recent=rows.filter(x=>x.d>=ctx.days[29]);const old=DAILY[ctx.days[1]]?.prices[key];const delta=old===undefined?null:now-old;let labels=[];if(delta!==null&&delta<0)labels.push('Giảm hôm nay');if(delta!==null&&delta>0)labels.push('Tăng hôm nay');if(recent.length>=30&&now<=Math.min(...recent.map(x=>x.p)))labels.push('Thấp nhất 30 ngày');const last=[3,2,1].map(d=>DAILY[ctx.days[d]]?.prices[key]);if(last.every(x=>x!==undefined)&&last[0]>last[1]&&last[1]>last[2]&&last[2]>now)labels.push('Giảm 3 ngày liên tiếp');if(last.every(x=>x===now))labels.push('Ổn định 3 ngày');if(last.every(x=>x!==undefined)&&last[0]>last[1]&&last[1]>last[2]&&now>last[2])labels.push('Tăng trở lại');if(watch[key]?.target>0&&now<=watch[key].target)labels.push('Đạt giá mục tiêu');return {rows,recent,delta,labels};}
function brandOf(name){const n=name.toLowerCase();return /^(mi |mi\d|xiaomi|redmi|poco|mipad)/.test(n)?'Xiaomi / Redmi / POCO':/^(vivo|iqoo)/.test(n)?'Vivo / iQOO':/^(oppo|oneplus)/.test(n)?'OPPO / OnePlus':/^honor/.test(n)?'HONOR':name.split(' ')[0]}
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
const openGroups=new Set();
let analysisCache=null, analysisFrame=0;
function invalidateAnalysis(){analysisCache=null;}
function scheduleAnalysis(){cancelAnimationFrame(analysisFrame);analysisFrame=requestAnimationFrame(()=>{analysisFrame=0;renderAnalysis()});}
function renderAnalysis(){
 if(panel.hidden)return;
 const q=document.getElementById('analysisSearch').value.toLowerCase().trim(),mode=document.getElementById('analysisFilter').value,brandSelect=document.getElementById('analysisBrand');
 const ctx={entries:Object.entries(DAILY).sort(),days:Object.fromEntries([1,2,3,7,14,29,30].map(d=>[d,dayKey(d)]))};
 if(!analysisCache||analysisCache.products!==ALL_PRODUCTS||analysisCache.daily!==DAILY||analysisCache.day!==dayKey()){
 const list=[];ALL_PRODUCTS.forEach(p=>p.variants.forEach(v=>v.rows.forEach(([c,price])=>{if(!price)return;const key=itemKey(p.name,v.storage,c),now=parsePrice(price);if(now===null)return;list.push({key,now,name:`${p.name} · ${v.storage} · ${c}`,p,v,c,...stats(key,now,ctx)})})));
 analysisCache={products:ALL_PRODUCTS,daily:DAILY,day:dayKey(),list};
 const brand=brandSelect.value;brandSelect.replaceChildren(new Option('Tất cả hãng','all'));for(const b of [...new Set(list.map(x=>brandOf(x.p.name)))].sort())brandSelect.add(new Option(b,b));brandSelect.value=[...brandSelect.options].some(o=>o.value===brand)?brand:'all';
 const summary=document.getElementById('analysisSummary');summary.replaceChildren();for(const [label,count,cls] of [['Giảm giá',list.filter(x=>x.delta<0).length,'daily-decrease'],['Tăng giá',list.filter(x=>x.delta>0).length,'daily-increase'],['Không đổi',list.filter(x=>x.delta===0).length,''],['Chưa có mốc',list.filter(x=>x.delta===null).length,''],['Ngày đã lưu',Object.keys(DAILY).length,'']]){const box=node('div','analysis-metric');box.append(node('span','',label),node('strong',cls,count));summary.append(box)}
 }
 const list=analysisCache.list;
 let rows=list.filter(x=>x.name.toLowerCase().includes(q)&&(brandSelect.value==='all'||brandOf(x.p.name)===brandSelect.value)&&(mode==='all'||mode==='down'&&x.delta<0||mode==='up'&&x.delta>0||mode==='watch'&&watch[x.key]||mode==='target'&&x.labels.includes('Đạt giá mục tiêu')||mode==='low'&&x.labels.includes('Thấp nhất 30 ngày')||mode==='trend'&&x.labels.includes('Giảm 3 ngày liên tiếp')));rows.sort((a,b)=>mode==='up'?(b.delta??-Infinity)-(a.delta??-Infinity):(a.delta??Infinity)-(b.delta??Infinity));
 const groups=new Map();for(const x of rows){if(!groups.has(x.p.name))groups.set(x.p.name,[]);groups.get(x.p.name).push(x)}
 const out=document.getElementById('analysisResults');out.replaceChildren();if(!rows.length){out.append(node('p','analysis-empty','Không có dữ liệu phù hợp.'));return}
 const fragment=document.createDocumentFragment();
 for(const [name,items] of groups){
 const card=node('article','analysis-card');const title=node('div','analysis-title');const heading=node('div','');heading.append(node('strong','',name),node('small','analysis-muted',`${items.length} phiên bản / màu`));title.append(heading);const toggle=node('button','analysis-toggle',openGroups.has(name)?'Thu gọn':'Xem tất cả');toggle.onclick=()=>{openGroups.has(name)?openGroups.delete(name):openGroups.add(name);renderAnalysis()};title.append(toggle);card.append(title);
 const visible=openGroups.has(name)?items:items.slice(0,1);for(const x of visible){const detail=node('div','analysis-variant');const top=node('div','analysis-title');top.append(node('span','analysis-muted',`${x.v.storage} · ${x.c}`));const star=node('button','analysis-star',watch[x.key]?'★':'☆');star.setAttribute('aria-label','Theo dõi '+x.name);star.onclick=()=>{if(watch[x.key])delete watch[x.key];else watch[x.key]={target:0};saveWatch();renderAnalysis()};top.append(star);detail.append(top,node('b','analysis-price',formatPrice(x.now)));
 const milestones=node('div','milestones');for(const d of [1,3,7,14,30]){const old=DAILY[ctx.days[d]]?.prices[x.key],el=node('div','milestone');el.append(node('small','analysis-muted',`${d} ngày`),node('strong',old===undefined?'analysis-muted':x.now<old?'daily-decrease':x.now>old?'daily-increase':'',old===undefined?'—':signed(x.now-old)));milestones.append(el)}detail.append(milestones);
 const recent=x.recent;if(recent.length>=2){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 300 48');svg.setAttribute('class','analysis-spark');const lo=Math.min(...recent.map(r=>r.p)),hi=Math.max(...recent.map(r=>r.p));const line=document.createElementNS(ns,'polyline');line.setAttribute('points',recent.map((r,i)=>`${4+i*292/(recent.length-1)},${44-(r.p-lo)*40/Math.max(1,hi-lo)}`).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke',recent.at(-1).p<=recent[0].p?'#16a34a':'#dc2626');line.setAttribute('stroke-width','2');svg.append(line);detail.append(svg)}else detail.append(node('small','analysis-muted','Chưa đủ mốc để vẽ xu hướng'));
 const foot=node('div','analysis-title');foot.append(node('small','analysis-muted',x.labels.join(' · ')||'Chưa có tín hiệu nổi bật'));const btn=node('button','analysis-history','Lịch sử ›');btn.onclick=()=>showHistory(x.p.name,x.v.storage,x.c);foot.append(btn);detail.append(foot);
 if(watch[x.key]){const label=node('label','analysis-target','Giá mục tiêu (đơn vị giá nguồn)');const input=document.createElement('input');input.type='number';input.min='0';input.value=watch[x.key].target||'';input.onchange=()=>{watch[x.key].target=Math.max(0,Number(input.value)||0);saveWatch();renderAnalysis()};label.append(input);detail.append(label)}card.append(detail)}fragment.append(card)}
 out.append(fragment);

}
function signed(n){return (n>0?'+':n<0?'−':'')+formatPrice(Math.abs(n))}
function saveWatch(){invalidateAnalysis();try{localStorage.setItem(watchKey,JSON.stringify(watch))}catch(e){alert('Không lưu được danh sách theo dõi')}}
for(const id of ['analysisSearch','analysisFilter','analysisBrand'])document.getElementById(id).addEventListener(id==='analysisSearch'?'input':'change',()=>scheduleAnalysis());
function switchTab(analysis){panel.hidden=!analysis;for(const id of ['toolbar','dailyPanel','priceGrid','floatingSearch'])document.getElementById(id).hidden=analysis;document.getElementById('tabAnalysis').setAttribute('aria-pressed',analysis);document.getElementById('tabPrices').setAttribute('aria-pressed',!analysis);renderAnalysis()}
document.getElementById('tabAnalysis').onclick=()=>switchTab(true);document.getElementById('tabPrices').onclick=()=>switchTab(false);
function drawHistory(target,key,current,subtitle){
 const fmt=n=>formatPrice(n); const signed=n=>n===0?'0':(n>0?'↑ +':'↓ −')+fmt(Math.abs(n));
 const tone=n=>n>0?'hist-up':n<0?'hist-down':'hist-muted';
 target.append(node('p','hist-sub',subtitle));
 const hero=node('div','hist-hero');hero.append(node('small','hist-muted','Giá nhập hiện tại'),node('strong','hist-price',current||'Chưa có giá'));target.append(hero);
 const tabs=node('div','hist-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Khoảng thời gian');target.append(tabs);
 const body=node('div','hist-body');target.append(body);
 const buttons=[];
 for(const d of [1,3,5,7]){const btn=node('button','hist-tab',d+' ngày');btn.type='button';btn.onclick=()=>draw(d);buttons.push([d,btn]);tabs.append(btn)}
 function draw(days){
  buttons.forEach(([d,b])=>b.setAttribute('aria-pressed',String(d===days)));body.replaceChildren();
  const rows=Object.entries(DAILY).sort(([a],[b])=>a.localeCompare(b)).filter(([d,s])=>d>=dayKey(days-1)&&d<=dayKey()&&Number.isFinite(s?.prices?.[key]));
  const status=document.getElementById('serverStatus')?.textContent||'';
  body.append(node('p','hist-source',status+' · Mốc 15h30 (giờ Việt Nam)'));
  if(!rows.length){const empty=node('div','hist-empty');empty.append(node('strong','','Chưa có lịch sử giá'),node('p','','Chưa ghi nhận mốc giá của phiên bản này trong '+days+' ngày. Dữ liệu sẽ xuất hiện khi có mốc thực tế.'));body.append(empty);return}
  const vals=rows.map(([d,s])=>s.prices[key]),lo=Math.min(...vals),hi=Math.max(...vals),avg=vals.reduce((a,b)=>a+b,0)/vals.length;
  const cards=node('div','hist-stats');for(const [label,val,cls] of [['Thấp nhất',lo,'hist-down'],['Cao nhất',hi,'hist-up'],['Trung bình',avg,'']]){const card=node('div','hist-stat');card.append(node('small','hist-muted',label),node('strong',cls,fmt(val)));cards.append(card)}body.append(cards);
  const chart=node('div','hist-chart');chart.append(node('strong','','Biểu đồ biến động giá'));
  const ns='http://www.w3.org/2000/svg';const el=(tag,attrs,text)=>{const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));if(text!==undefined)e.textContent=text;return e};
  const svg=el('svg',{viewBox:'0 0 420 190',role:'img','aria-label':'Biểu đồ giá theo ngày'});const pad=Math.max((hi-lo)*.12,1),min=lo-pad,max=hi+pad;
  const y=v=>145-(v-min)*125/(max-min);const x=d=>days===1?240:75+(days-1-Math.round((Date.parse(dayKey())-Date.parse(d))/86400000))*330/(days-1);
  for(let i=0;i<4;i++){const v=min+(max-min)*i/3,yy=y(v);svg.append(el('line',{x1:75,x2:405,y1:yy,y2:yy,stroke:'currentColor',opacity:'.12'}),el('text',{x:68,y:yy+4,'text-anchor':'end',fill:'currentColor','font-size':10},fmt(v)))}
  for(const n of new Set([days-1,Math.floor((days-1)/2),0])){const d=dayKey(n);svg.append(el('text',{x:x(d),y:170,'text-anchor':days===1?'middle':n===0?'end':n===days-1?'start':'middle',fill:'currentColor','font-size':10},d.slice(8)+'/'+d.slice(5,7)))}
  const pts=rows.map(([d,s])=>[x(d),y(s.prices[key])]);if(pts.length>1)svg.append(el('polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#2563eb','stroke-width':2.5,'stroke-linejoin':'round'}));pts.forEach(([x,y],i)=>{const dot=el('circle',{cx:x,cy:y,r:3.5,fill:'#2563eb'});dot.append(el('title',{},rows[i][0]+': '+fmt(vals[i])));svg.append(dot)});chart.append(svg);if(rows.length===1)chart.append(node('small','hist-muted','Mới có 1 mốc giá, chưa đủ để xác định xu hướng.'));body.append(chart);
  body.append(node('h3','hist-list-title','Lịch sử cập nhật · '+rows.length+' mốc'));
  const table=node('table','hist-table'),head=node('thead');const hr=node('tr');for(const t of ['Ngày','Giá nhập','Thay đổi'])hr.append(node('th','',t));head.append(hr);table.append(head);const tb=node('tbody');for(let i=rows.length-1;i>=0;i--){const tr=node('tr'),delta=i?vals[i]-vals[i-1]:null;tr.append(node('td','',rows[i][0].split('-').reverse().join('/')),node('td','',fmt(vals[i])),node('td',delta===null?'hist-muted':tone(delta),delta===null?'—':signed(delta)));tb.append(tr)}table.append(tb);body.append(table,node('p','hist-source','Thay đổi so với mốc ghi nhận liền trước; ngày thiếu dữ liệu không được nội suy. Giá giữ nguyên đơn vị nguồn.'));
 }draw(3);
}

