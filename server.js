// Zero-dependency server: static files + session auth. Swap the credential lookup for a DB in Phase 2.
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000,PUB=path.join(__dirname,'public'),PROD=process.env.NODE_ENV==='production';
const hashPw=(pw,salt=crypto.randomBytes(16).toString('hex'))=>salt+':'+crypto.scryptSync(pw,salt,64).toString('hex');
if(process.argv[2]==='--hash'){console.log(hashPw(process.argv[3]||''));process.exit()}
const USER=process.env.ADMIN_USER||'admin';
let HASH=process.env.ADMIN_PASSWORD_HASH;
if(!HASH){const pw=crypto.randomBytes(9).toString('base64url');HASH=hashPw(pw);
 console.log(`\n[DEV] No ADMIN_PASSWORD_HASH set. Temporary login -> ${USER} / ${pw}\n      Set ADMIN_PASSWORD_HASH (npm run hash -- "yourpassword") for a permanent one.\n`)}
const verify=(pw,stored)=>{const[s,h]=stored.split(':');const a=Buffer.from(h,'hex'),b=crypto.scryptSync(pw,s,64);return a.length===b.length&&crypto.timingSafeEqual(a,b)};
const sessions=new Map(),fails=new Map(),DAY=864e5;
const cookie=(r)=>Object.fromEntries((r.headers.cookie||'').split(';').map(c=>c.trim().split('=')).filter(c=>c[0]));
const session=r=>{const s=sessions.get(cookie(r).sid);if(s&&s.exp>Date.now())return s;return null};
const send=(res,code,obj,h={})=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store',...h});res.end(JSON.stringify(obj))};
const body=r=>new Promise(ok=>{let d='';r.on('data',c=>{d+=c;if(d.length>1e4)r.destroy()});r.on('end',()=>{try{ok(JSON.parse(d))}catch{ok({})}})});
const sec={'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:"};
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
http.createServer(async(req,res)=>{
 Object.entries(sec).forEach(([k,v])=>res.setHeader(k,v));
 const url=new URL(req.url,'http://x'),ip=req.socket.remoteAddress;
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
  return send(res,404,{error:'not_found'}); // Phase 2+: add authenticated API routes here
 }
 let p=path.normalize(path.join(PUB,url.pathname==='/'?'index.html':url.pathname));
 if(!p.startsWith(PUB)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){res.writeHead(404);return res.end('Not found')}
 res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res);
}).listen(PORT,()=>console.log('Workshop app on http://localhost:'+PORT));
