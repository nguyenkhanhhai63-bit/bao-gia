// ===== CẤU HÌNH NGUỒN BẢNG GIÁ =====
// Không cần chỉnh file này khi thay đổi lợi nhuận.

const SOURCE_SHEET_ID = "1B0lsfTAz0T2YL2-J5D3ufloYwqlJeZbdqxn06VRbTno";
const SOURCE_GID = "731021545";

// Website kiểm tra giá nguồn + mức lãi mới mỗi 60 giây.
const AUTO_REFRESH_MS = 60000;

function parseCSV(text){
  const rows=[]; let row=[],cell="",q=false;
  for(let i=0;i<text.length;i++){
    const c=text[i],n=text[i+1];
    if(c=='"'&&q&&n=='"'){cell+='"';i++}
    else if(c=='"'){q=!q}
    else if(c==','&&!q){row.push(cell);cell=""}
    else if((c=='\n'||c=='\r')&&!q){
      if(c=='\r'&&n=='\n')i++;
      row.push(cell);
      if(row.some(x=>String(x).trim()!==""))rows.push(row);
      row=[];cell="";
    }else cell+=c;
  }
  if(cell.length||row.length){
    row.push(cell);
    if(row.some(x=>String(x).trim()!==""))rows.push(row);
  }
  return rows;
}

function parsePrice(value){
  const clean=String(value||"").trim().replace(/[^\d]/g,"");
  return clean?Number(clean):null;
}

function formatPrice(value){
  return Math.round(value).toLocaleString("vi-VN").replaceAll(",",".");
}

function normalizeData(rows){
  if(rows.length<2)return [];
  const h=rows[0].map(x=>String(x).trim().toLowerCase());
  const modelIndex=h.indexOf("model");
  const memIndex=h.indexOf("mem");
  const colorIndex=h.indexOf("color");
  const priceIndex=h.indexOf("price");
  if([modelIndex,memIndex,colorIndex,priceIndex].some(i=>i<0)){
    throw new Error("Nguồn dữ liệu không đúng cấu trúc.");
  }
  return rows.slice(1).map(r=>{
    const model=String(r[modelIndex]||"").trim();
    const mem=String(r[memIndex]||"").trim();
    const color=String(r[colorIndex]||"").trim();
    const base=parsePrice(r[priceIndex]);

    // Vẫn giữ dòng sản phẩm/màu dù chưa có giá.
    // Khi "Chỉ hiện hàng có giá" được bật thì giao diện mới ẩn các dòng này.
    if(!model||!mem||!color)return null;

    return {
      model,
      mem,
      color,
      price: base===null ? "" : formatPrice(base)
    };
  }).filter(Boolean);
}


const key=(m,v,c)=>JSON.stringify([m.trim().toLowerCase(),v.trim().toLowerCase(),c.trim().toLowerCase()]);
export async function capture(env, time=Date.now()) {const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(time));const url=`https://docs.google.com/spreadsheets/d/${SOURCE_SHEET_ID}/gviz/tq?tqx=out:csv&tq&gid=${SOURCE_GID}&range=A:D&headers=1&_=${Date.now()}`;const r=await fetch(url);if(!r.ok)throw Error('Source '+r.status);const prices={};for(const x of normalizeData(parseCSV(await r.text())))if(x.price)prices[key(x.model,x.mem,x.color)]=parsePrice(x.price);if(!Object.keys(prices).length)throw Error('Empty prices');await env.DB.prepare('INSERT OR IGNORE INTO snapshots(day,time,prices) VALUES(?,?,?)').bind(day,Date.now(),JSON.stringify(prices)).run();}
export default {async scheduled(event,env,ctx){ctx.waitUntil(capture(env,event.scheduledTime))},async fetch(request,env){const u=new URL(request.url);if(u.pathname.endsWith('/api/price-history')&&request.method==='GET'){const {results}=await env.DB.prepare('SELECT day,time,prices FROM snapshots ORDER BY day DESC LIMIT 90').all();return Response.json({days:Object.fromEntries(results.map(x=>[x.day,{time:x.time,prices:JSON.parse(x.prices)}]))},{headers:{'Cache-Control':'no-store'}})}return env.ASSETS.fetch(request)}};
