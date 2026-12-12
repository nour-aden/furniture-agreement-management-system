/*
 * ALWAAX STUDIO - Furniture Workshop Management System (Phase 1 + 2)
 * ONLY 3 FILES:  server.js (this file)  |  index.html (whole website)  |  schema.sql (database)
 * Zero dependencies - needs Node.js 18+.  Start:  node server.js   ->  http://localhost:3000
 *
 * IMPORTANT: GitHub only STORES these files. GitHub Pages cannot run server.js, and login + database
 * need a server. Host on any Node host (Render, Railway, Fly.io, a VPS...): Start command = node server.js
 *
 * SETUP (Soomaali):
 *  1. Supabase.com -> New project. SQL Editor -> geli dhammaan schema.sql -> Run.
 *  2. Supabase -> Project Settings -> API: koobi "Project URL" iyo "service_role" key (SIR - ha gelin GitHub).
 *  3. Furaha sirta ah (dooro MID): ADMIN_PASSWORD=furahaaga (fudud, kaliya ka geli host-ka environment variables)
 *     AMA ADMIN_PASSWORD_HASH=<node server.js --hash "furahaaga">
 *  4. Environment variables (host-ka dashboard-kiisa, AMA fayl .env oo aan GitHub la gelin):
 *       ADMIN_USER=admin
 *       ADMIN_PASSWORD_HASH=<hash tallaabada 3>
 *       SUPABASE_URL=https://xxxx.supabase.co
 *       SUPABASE_SERVICE_ROLE_KEY=<service_role key>
 *       NODE_ENV=production      (haddii HTTPS la isticmaalo)
 *       TRUST_PROXY=1            (haddii host-ku proxy yahay, sida Render)
 *       SUPABASE_BUCKET=order-images   (ikhtiyaari)
 *  Without ADMIN_PASSWORD_HASH a random temporary password is printed in the console at start (dev only).
 *  Without the Supabase variables the site runs, and the Customers/Orders pages show "Database not connected".
 */
// Zero-dependency server: static files + session auth. Swap the credential lookup for a DB in Phase 2.
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
try{for(const l of fs.readFileSync(path.join(__dirname,'.env'),'utf8').split(/\r?\n/)){const m=l.match(/^\s*([A-Z0-9_]+)\s*=\s*([^#]*?)\s*(#.*)?$/);if(m&&!(m[1] in process.env))process.env[m[1]]=m[2].replace(/^(['"])(.*)\1$/,'$2')}}catch{}
const PORT=process.env.PORT||3000,PUB=path.join(__dirname,'public'),PROD=process.env.NODE_ENV==='production';
const hashPw=(pw,salt=crypto.randomBytes(16).toString('hex'))=>salt+':'+crypto.scryptSync(pw,salt,64).toString('hex');
if(process.argv[2]==='--hash'){console.log(hashPw(process.argv[3]||''));process.exit()}
const USER=process.env.ADMIN_USER||'admin';
let HASH=process.env.ADMIN_PASSWORD_HASH;
if(!HASH&&process.env.ADMIN_PASSWORD){if(process.env.ADMIN_PASSWORD.length<8)console.warn('[WARN] ADMIN_PASSWORD is shorter than 8 characters - use a longer one.');HASH=hashPw(process.env.ADMIN_PASSWORD)} // easier alternative to ADMIN_PASSWORD_HASH: set it ONLY as a private host environment variable, never in GitHub
if(!HASH){const pw=crypto.randomBytes(9).toString('base64url');HASH=hashPw(pw);
 console.log(`\n[DEV] No ADMIN_PASSWORD_HASH set. Temporary login -> ${USER} / ${pw}\n      Set ADMIN_PASSWORD_HASH (npm run hash -- "yourpassword") for a permanent one.\n`)}
const verify=(pw,stored)=>{const[s,h]=stored.split(':');const a=Buffer.from(h,'hex'),b=crypto.scryptSync(pw,s,64);return a.length===b.length&&crypto.timingSafeEqual(a,b)};
const sessions=new Map(),fails=new Map(),DAY=864e5;
const cookie=(r)=>Object.fromEntries((r.headers.cookie||'').split(';').map(c=>c.trim().split('=')).filter(c=>c[0]));
const session=r=>{const s=sessions.get(cookie(r).sid);if(s&&s.exp>Date.now())return s;return null};
const send=(res,code,obj,h={})=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store',...h});res.end(JSON.stringify(obj))};
const body=r=>new Promise(ok=>{let d='';r.on('data',c=>{d+=c;if(d.length>1e5)r.destroy()});r.on('end',()=>{try{ok(JSON.parse(d))}catch{ok({})}})});
const sec={'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin'};
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
const db=(()=>{
// Server-side Supabase access (PostgREST + Storage over fetch). The service key never leaves this process.
const U=()=>(process.env.SUPABASE_URL||'').replace(/\/$/,''),K=()=>process.env.SUPABASE_SERVICE_ROLE_KEY||'';
const BUCKET=()=>process.env.SUPABASE_BUCKET||'order-images';
class DbError extends Error{constructor(status,code,detail){super(code);this.status=status;this.code=code;this.detail=detail}}
const configured=()=>!!(U()&&K());
const auth=()=>K().startsWith('sb_')?{apikey:K()}:{apikey:K(),Authorization:'Bearer '+K()}; // new sb_secret_ keys go in apikey only; legacy service_role JWT also goes in Authorization
async function rest(method,pathq,body){
 const r=await fetch(U()+'/rest/v1/'+pathq,{method,headers:{...auth(),'Content-Type':'application/json',Prefer:'return=representation'},body:body===undefined?undefined:JSON.stringify(body)});
 const txt=await r.text();let j=null;try{j=txt?JSON.parse(txt):null}catch{}
 if(!r.ok)throw new DbError(r.status,j?.code==='23505'?'duplicate':j?.code==='23503'?'fk':'db',j?.message);
 return j}
async function count(table){
 const r=await fetch(U()+'/rest/v1/'+table+'?select=id&limit=1',{headers:{...auth(),Prefer:'count=exact'}});
 if(!r.ok)throw new DbError(r.status,'db');return +((r.headers.get('content-range')||'*/0').split('/')[1])||0}
const so=(m,p,body,h={})=>fetch(U()+'/storage/v1/'+p,{method:m,headers:{...auth(),...h},body});
const storage={
 async put(p,buf,type){const r=await so('POST',`object/${BUCKET()}/${p}`,buf,{'Content-Type':type,'x-upsert':'false'});if(!r.ok)throw new DbError(502,'storage')},
 async get(p){const r=await so('GET',`object/authenticated/${BUCKET()}/${p}`);if(!r.ok)throw new DbError(r.status===404?404:502,'storage');return Buffer.from(await r.arrayBuffer())},
 async remove(ps){const r=await so('DELETE',`object/${BUCKET()}`,JSON.stringify({prefixes:ps}),{'Content-Type':'application/json'});if(!r.ok)throw new DbError(502,'storage')}};
return{rest,count,storage,configured,DbError};
})();
// Authenticated JSON API for customers, orders, images, dashboard. All input is validated here (server-side).
const ID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CATS=['wardrobe','bed','door','table','chair','other'],STAT=['pending','in_progress','completed','delivered','cancelled'],UNITS=['cm','m','in'];
const LABEL={wardrobe:'Wardrobe',bed:'Bed',door:'Door',table:'Table',chair:'Chair'};
const TYPES={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'},MAX_IMG=5*1024*1024,MAX_PER_ORDER=8;
const s=(v,max)=>typeof v==='string'?v.trim().slice(0,max+1):'';
const nn=v=>v||null,digits=v=>String(v).replace(/\D/g,'');
const isDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const magic=(b,t)=>t==='image/jpeg'?b[0]===0xff&&b[1]===0xd8&&b[2]===0xff:t==='image/png'?b.slice(0,4).equals(Buffer.from([0x89,0x50,0x4e,0x47])):b.slice(0,4).toString()==='RIFF'&&b.slice(8,12).toString()==='WEBP';
const qclean=v=>String(v||'').replace(/[^\p{L}\p{N}\s+\-.@]/gu,'').trim().slice(0,60);
const sortOf=(v,ok,def)=>{const[c,d]=String(v||'').split(':');return(ok.includes(c)?c:def[0])+'.'+(d==='asc'||d==='desc'?d:def[1])};
const raw=(r,max)=>new Promise((ok,no)=>{const c=[];let n=0,big=false;r.on('data',d=>{n+=d.length;if(n>max)big=true;else c.push(d)});r.on('end',()=>ok(big?null:Buffer.concat(c)));r.on('error',no)});

function vCustomer(b){const e={},d={full_name:s(b.full_name,120),phone:s(b.phone,30),address:s(b.address,300),notes:s(b.notes,2000)};
 if(!d.full_name)e.full_name='v_required';else if(d.full_name.length<2||d.full_name.length>120)e.full_name='v_name';
 if(!d.phone)e.phone='v_required';else if(!/^\+?[\d\s\-().]{5,30}$/.test(d.phone)||digits(d.phone).length<5)e.phone='v_phone';
 if(d.address.length>300)e.address='v_long';if(d.notes.length>2000)e.notes='v_long';
 return{e,d:{...d,address:nn(d.address),notes:nn(d.notes)}}}
function vOrder(b){const e={},d={customer_id:s(b.customer_id,40),category:s(b.category,20),product_name:s(b.product_name,120),description:s(b.description,2000),measure_unit:s(b.measure_unit,3)||'cm',materials:s(b.materials,300),colors:s(b.colors,300),instructions:s(b.instructions,2000),order_date:s(b.order_date,10),expected_date:s(b.expected_date,10)};
 if(!ID.test(d.customer_id))e.customer_id='v_required';
 if(!CATS.includes(d.category))e.category='v_choice';
 if(!d.product_name&&LABEL[d.category])d.product_name=LABEL[d.category];
 if(!d.product_name)e.product_name='v_required';else if(d.product_name.length<2||d.product_name.length>120)e.product_name='v_name';
 for(const[k,m]of[['description',2000],['instructions',2000],['materials',300],['colors',300]])if(d[k].length>m)e[k]='v_long';
 if(!UNITS.includes(d.measure_unit))e.measure_unit='v_choice';
 if(!d.order_date)e.order_date='v_required';else if(!isDate(d.order_date))e.order_date='v_date';
 if(d.expected_date){if(!isDate(d.expected_date))e.expected_date='v_date';else if(!e.order_date&&d.expected_date<d.order_date)e.expected_date='v_date_order'}
 const m=[];if(Array.isArray(b.measurements)){if(b.measurements.length>12)e.measurements='v_long';else for(const r of b.measurements){const label=s(r&&r.label,40),rawv=String(r&&r.value!=null?r.value:'').trim().replace(',','.');if(!rawv)continue;const n=Number(rawv);if(!label||label.length>40||!isFinite(n)||n<0||n>99999){e.measurements='v_number';break}m.push({label,value:n})}}
 else if(b.measurements!==undefined)e.measurements='v_choice';
 return{e,d:{...d,measurements:m,description:nn(d.description),materials:nn(d.materials),colors:nn(d.colors),instructions:nn(d.instructions),expected_date:nn(d.expected_date)}}}

async function dashboard(){const today=new Date().toISOString().slice(0,10);
 const[cc,ords,recentO,recentC]=await Promise.all([db.count('customers'),db.rest('GET','orders?select=id,order_number,status,expected_date&limit=20000'),
  db.rest('GET','orders?select=id,order_number,product_name,category,status,order_date,customers(full_name)&order=created_at.desc&limit=5'),
  db.rest('GET','customers?select=id,full_name,phone,created_at&order=created_at.desc&limit=5')]);
 const by=Object.fromEntries(STAT.map(k=>[k,0]));ords.forEach(o=>{if(o.status in by)by[o.status]++});
 const od=ords.filter(o=>o.expected_date&&o.expected_date<today&&(o.status==='pending'||o.status==='in_progress'));
 return{customers:cc,orders:ords.length,by,recent_orders:recentO,recent_customers:recentC,overdue_count:od.length,overdue:od.slice(0,5).map(o=>({id:o.id,order_number:o.order_number}))}}

const api=async function api(req,res,url,{send,body}){
 const m=req.method,seg=url.pathname.split('/').filter(Boolean).slice(1),[a,id,c]=seg,ok=(x,code=200)=>send(res,code,x);
 const nf=()=>send(res,404,{error:'not_found'}),inv=e=>send(res,400,{error:'invalid',fields:e});
 if(!db.configured())return send(res,503,{error:'db_not_configured'});
 if(m!=='GET'){const o=req.headers.origin;if(o){let h;try{h=new URL(o).host}catch{}if(h!==req.headers.host)return send(res,403,{error:'forbidden'})}}
 const upload=a==='orders'&&c==='images'&&m==='POST';
 if(['POST','PUT','PATCH'].includes(m)&&!upload&&!(req.headers['content-type']||'').includes('application/json'))return send(res,415,{error:'file_type'});
 try{
  if(a==='dashboard'&&m==='GET')return ok(await dashboard());
  if(a==='customers'){
   if(!id){
    if(m==='GET'){let p='customers?select=*&limit=500&order='+sortOf(url.searchParams.get('sort'),['created_at','full_name'],['created_at','desc']);const q=qclean(url.searchParams.get('q'));
     if(q)p+='&or='+encodeURIComponent(`(full_name.ilike.*${q}*,phone.ilike.*${q}*)`);
     const[items,os]=await Promise.all([db.rest('GET',p),db.rest('GET','orders?select=customer_id&limit=20000')]);const n={};os.forEach(o=>n[o.customer_id]=(n[o.customer_id]||0)+1);
     return ok({items:items.map(i=>({...i,order_count:n[i.id]||0}))})}
    if(m==='POST'){const{e,d}=vCustomer(await body(req));if(Object.keys(e).length)return inv(e);
     const dup=await db.rest('GET','customers?select=id,full_name&limit=1&phone_digits=eq.'+digits(d.phone));
     if(dup.length)return send(res,409,{error:'duplicate',fields:{phone:'v_dup_phone'},existing:dup[0]});
     return ok({item:(await db.rest('POST','customers',d))[0]},201)}
   }else if(ID.test(id)){
    if(m==='GET'){const cu=await db.rest('GET','customers?select=*&id=eq.'+id);if(!cu.length)return nf();
     return ok({customer:cu[0],orders:await db.rest('GET','orders?select=id,order_number,product_name,category,status,order_date,expected_date&order=created_at.desc&customer_id=eq.'+id)})}
    if(m==='PUT'){const{e,d}=vCustomer(await body(req));if(Object.keys(e).length)return inv(e);
     const dup=await db.rest('GET','customers?select=id,full_name&limit=1&id=neq.'+id+'&phone_digits=eq.'+digits(d.phone));
     if(dup.length)return send(res,409,{error:'duplicate',fields:{phone:'v_dup_phone'},existing:dup[0]});
     const r=await db.rest('PATCH','customers?id=eq.'+id,d);return r.length?ok({item:r[0]}):nf()}
    if(m==='DELETE'){const has=await db.rest('GET','orders?select=id&limit=1&customer_id=eq.'+id);if(has.length)return send(res,409,{error:'has_orders'});
     const r=await db.rest('DELETE','customers?id=eq.'+id);return r.length?ok({ok:1}):nf()}
   }
   return nf()}
  if(a==='orders'){
   if(!id){
    if(m==='GET'){const u=url.searchParams;let p='orders?select=*,customers(full_name,phone)&limit=500&order='+sortOf(u.get('sort'),['created_at','expected_date','order_date'],['created_at','desc']);
     if(STAT.includes(u.get('status')))p+='&status=eq.'+u.get('status');if(CATS.includes(u.get('category')))p+='&category=eq.'+u.get('category');if(ID.test(u.get('customer_id')||''))p+='&customer_id=eq.'+u.get('customer_id');
     const q=qclean(u.get('q'));if(q)p+='&or='+encodeURIComponent(`(order_number.ilike.*${q}*,product_name.ilike.*${q}*)`);
     return ok({items:await db.rest('GET',p)})}
    if(m==='POST'){const{e,d}=vOrder(await body(req));if(Object.keys(e).length)return inv(e);
     if(!(await db.rest('GET','customers?select=id&id=eq.'+d.customer_id)).length)return inv({customer_id:'v_choice'});
     return ok({item:(await db.rest('POST','orders',d))[0]},201)}
   }else if(ID.test(id)){
    if(!c){
     if(m==='GET'){const o=await db.rest('GET','orders?select=*,customers(id,full_name,phone)&id=eq.'+id);if(!o.length)return nf();
      return ok({order:o[0],images:await db.rest('GET','order_images?select=id,file_name,mime_type,size_bytes,created_at&order=created_at.asc&order_id=eq.'+id)})}
     if(m==='PUT'){const{e,d}=vOrder(await body(req));if(Object.keys(e).length)return inv(e);
      if(!(await db.rest('GET','customers?select=id&id=eq.'+d.customer_id)).length)return inv({customer_id:'v_choice'});
      const r=await db.rest('PATCH','orders?id=eq.'+id,d);return r.length?ok({item:r[0]}):nf()}
     if(m==='DELETE'){const imgs=await db.rest('GET','order_images?select=storage_path&order_id=eq.'+id);
      if(imgs.length)try{await db.storage.remove(imgs.map(i=>i.storage_path))}catch(x){console.warn('storage cleanup failed:',x.code)}
      const r=await db.rest('DELETE','orders?id=eq.'+id);return r.length?ok({ok:1}):nf()}
    }else if(c==='status'&&m==='PATCH'){const st=s((await body(req)).status,20);if(!STAT.includes(st))return inv({status:'v_choice'});
     const r=await db.rest('PATCH','orders?id=eq.'+id,{status:st});return r.length?ok({item:r[0]}):nf()}
    else if(upload){const type=(req.headers['content-type']||'').split(';')[0].trim().toLowerCase(),buf=await raw(req,MAX_IMG);
     if(!TYPES[type])return send(res,415,{error:'file_type'});if(!buf)return send(res,413,{error:'file_big'});
     if(!buf.length||!magic(buf,type))return send(res,415,{error:'file_type'});
     if(!(await db.rest('GET','orders?select=id&id=eq.'+id)).length)return nf();
     if((await db.rest('GET','order_images?select=id&order_id=eq.'+id)).length>=MAX_PER_ORDER)return send(res,400,{error:'img_max'});
     const path=`${id}/${crypto.randomUUID()}.${TYPES[type]}`;await db.storage.put(path,buf,type);
     try{const r=await db.rest('POST','order_images',{order_id:id,storage_path:path,file_name:s(url.searchParams.get('name'),150)||'image',mime_type:type,size_bytes:buf.length});
      return ok({item:{id:r[0].id,file_name:r[0].file_name}},201)}catch(x){await db.storage.remove([path]).catch(()=>{});throw x}}
   }
   return nf()}
  if(a==='images'&&ID.test(id||'')){
   const r=await db.rest('GET','order_images?select=storage_path,mime_type&id=eq.'+id);if(!r.length)return nf();
   if(m==='DELETE'){await db.storage.remove([r[0].storage_path]).catch(x=>console.warn('storage remove failed:',x.code));await db.rest('DELETE','order_images?id=eq.'+id);return ok({ok:1})}
   if(m==='GET'&&c==='file'){const buf=await db.storage.get(r[0].storage_path);
    res.writeHead(200,{'Content-Type':r[0].mime_type,'Content-Length':buf.length,'Cache-Control':'private, max-age=300'});return res.end(buf)}
  }
  return nf();
 }catch(e){
  if(e instanceof db.DbError){if(e.status===404)return nf();if(e.code==='duplicate')return send(res,409,{error:'duplicate'});if(e.code==='fk')return send(res,409,{error:'has_orders'});console.error('db error',e.status,e.code,e.detail||'');return send(res,502,{error:'server'})}
  if(e instanceof TypeError||e.cause){console.error('db unreachable:',e.cause&&e.cause.code||e.message);return send(res,502,{error:'db_unreachable'})}
  console.error('api error',e);return send(res,500,{error:'server'})}
};

const PAGE=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const sha=x=>"'sha256-"+crypto.createHash('sha256').update(x).digest('base64')+"'";
const CSP="default-src 'self'; script-src "+(PAGE.match(/<script>[\s\S]*?<\/script>/g)||[]).map(m=>sha(m.slice(8,-9))).join(' ')+"; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
http.createServer(async(req,res)=>{
 Object.entries(sec).forEach(([k,v])=>res.setHeader(k,v));
 const url=new URL(req.url,'http://x'),ip=(process.env.TRUST_PROXY&&(req.headers['x-forwarded-for']||'').split(',')[0].trim())||req.socket.remoteAddress;
 if(url.pathname==='/api/login'&&req.method==='POST'){
  const f=fails.get(ip)||{n:0,t:0};if(Date.now()-f.t>9e5)f.n=0;
  if(f.n>=5)return send(res,429,{error:'rate'});
  if(!(req.headers['content-type']||'').includes('application/json'))return send(res,415,{error:'type'});
  const{username,password,remember}=await body(req);
  const ok=typeof password==='string'&&username===USER&verify(password,HASH);
  if(!ok){fails.set(ip,{n:f.n+1,t:Date.now()});return send(res,401,{error:'cred'})}
  fails.delete(ip);const sid=crypto.randomBytes(32).toString('hex'),ttl=remember?30*DAY:DAY;
  sessions.set(sid,{user:USER,exp:Date.now()+ttl});
  return send(res,200,{user:{name:USER}},{'Set-Cookie':`sid=${sid}; HttpOnly; SameSite=Strict; Path=/;${remember?` Max-Age=${ttl/1e3};`:''}${PROD?' Secure;':''}`});
 }
 if(url.pathname==='/api/logout'&&req.method==='POST'){sessions.delete(cookie(req).sid);return send(res,200,{ok:1},{'Set-Cookie':'sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'})}
 if(url.pathname.startsWith('/api/')){const s=session(req);if(!s)return send(res,401,{error:'auth'});
  if(url.pathname==='/api/me')return send(res,200,{user:{name:s.user}});
  return await api(req,res,url,{send,body});
 }
 if(url.pathname==='/'||url.pathname==='/index.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':CSP,'Cache-Control':'no-cache'});return res.end(PAGE)}
 res.writeHead(404);res.end('Not found');
}).listen(PORT,()=>console.log('Workshop app on http://localhost:'+PORT));
