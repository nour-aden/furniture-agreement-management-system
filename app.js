import {BRAND} from './config.js';import {T} from './i18n.js';import {S} from './sample.js';
const ls=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}};
const jp=s=>{try{return JSON.parse(s)}catch{return{}}};
const brand={...BRAND,...jp(ls('brand','{}'))};
const st={lang:ls('lang','en')==='so'?'so':'en',auth:false,route:'dashboard',menu:false,notif:false,pw:false,err:'',busy:false,user:''};
const t=(k,v={})=>(T[st.lang][k]??T.en[k]??k).replace(/\{(\w+)\}/g,(_,x)=>v[x]);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const P={grid:'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',users:'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',box:'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',file:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8',card:'M2 5h20v14H2zM2 10h20',receipt:'M5 2v20l3-2 2 2 2-2 2 2 2-2 3 2V2zM9 7h6M9 11h6',chart:'M3 3v18h18M7 15l4-4 3 3 5-6',cog:'M4 6h16M4 12h16M4 18h16M8 4v4M16 10v4M10 16v4',bell:'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',menu:'M3 6h18M3 12h18M3 18h18',out:'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',plus:'M12 5v14M5 12h14',eye:'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',eyeoff:'M17.9 17.9A10.9 10.9 0 0 1 12 20c-7 0-11-8-11-8a18 18 0 0 1 5-5.9M9.9 4.2A9 9 0 0 1 12 4c7 0 11 8 11 8a18 18 0 0 1-2.2 3.2M1 1l22 22',dollar:'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',clock:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M12 6v6l4 2',check:'M20 6L9 17l-5-5',alert:'M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const NAV=[['dashboard','grid'],['customers','users'],['orders','box'],['contracts','file'],['payments','card'],['receipts','receipt'],['reports','chart'],['settings','cog']];
const money=n=>new Intl.NumberFormat(st.lang==='so'?'so-SO':'en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n);
const logo=()=>`<div class="logo"><span class="mark">${esc(brand.mark)}</span><span class="bn">${esc(brand.name)}</span></div>`;
const langSw=()=>`<div class="seg" role="group" aria-label="${t('lang')}">${['en','so'].map(l=>`<button data-lang="${l}" class="${st.lang===l?'on':''}" aria-pressed="${st.lang===l}">${l.toUpperCase()}</button>`).join('')}</div>`;

function login(){return `<div class="lg"><section class="lg-l">${logo()}<h2>${esc(brand.tagline[st.lang])}</h2><div class="wood"></div></section>
<section class="lg-r"><div class="lg-top">${langSw()}</div><form id="lf" class="lf" autocomplete="on"><h1>${t('login_title')}</h1><p class="mut">${t('login_sub')}</p>
<label>${t('username')}<input id="u" name="username" autocomplete="username" required autofocus></label>
<label>${t('password')}<span class="pw"><input id="p" name="password" type="${st.pw?'text':'password'}" autocomplete="current-password" required><button type="button" data-act="pw" aria-label="${t(st.pw?'hide':'show')}">${ic(st.pw?'eyeoff':'eye')}</button></span></label>
<label class="chk"><input type="checkbox" id="r"> ${t('remember')}</label>
${st.err?`<div class="err" role="alert">${t(st.err)}</div>`:''}
<button class="btn pri" ${st.busy?'disabled':''}>${t(st.busy?'signing':'signin')}</button></form></section></div>`}

function chart(){const d=S.months,W=600,H=220,m=30,max=Math.max(...d)*1.1,bw=(W-m*2)/d.length;
 const pts=d.map((v,i)=>[m+bw*i+bw/2,H-m-(v/max)*(H-m*2)]);
 return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${t('revenue')}">${[0,.5,1].map(g=>`<line x1="${m}" x2="${W-m}" y1="${H-m-g*(H-m*2)}" y2="${H-m-g*(H-m*2)}" class="grid"/>`).join('')}
 ${d.map((v,i)=>`<rect x="${m+bw*i+bw*.2}" y="${pts[i][1]}" width="${bw*.6}" height="${H-m-pts[i][1]}" rx="4" class="bar"/><text x="${pts[i][0]}" y="${H-10}" class="tx">${T[st.lang].months[i]}</text>`).join('')}
 <polyline points="${pts.map(p=>p.join(',')).join(' ')}" class="line"/></svg>`}

function dash(){const s=S.stats,cards=[['s_customers',s.customers,'users'],['s_orders',s.orders,'box'],['s_progress',s.progress,'clock'],['s_done',s.done,'check'],['s_revenue',money(s.revenue),'dollar'],['s_received',money(s.received),'card'],['s_due',money(s.due),'alert']];
 return `<div class="hd"><div><h1>${t('welcome')}, ${esc(st.user)}</h1><p class="mut">${t('subtitle')}</p></div><span class="badge">${t('sample')}</span></div>
<div class="stats">${cards.map(([k,v,i])=>`<div class="card stat"><span class="ico">${ic(i)}</span><div><div class="mut sm">${t(k)}</div><div class="num">${v}</div></div></div>`).join('')}</div>
<div class="qa card"><b>${t('quick')}</b><div class="qb">${[['q_order','orders'],['q_customer','customers'],['q_payment','payments'],['q_contract','contracts']].map(([k,r])=>`<button class="btn" data-go="${r}">${ic('plus')}${t(k)}</button>`).join('')}</div></div>
<div class="g2"><div class="card"><div class="ch"><h3>${t('revenue')}</h3><span class="mut sm">${t('last12')}</span></div>${chart()}</div>
<div class="card"><h3>${t('activity')}</h3><ul class="act">${S.acts.map(([k,v,a,n,i])=>`<li><span class="ico sm">${ic(i)}</span><div>${esc(t(k,v))}<div class="mut sm">${t(a,{n})}</div></div></li>`).join('')}</ul></div></div>
<div class="card"><h3>${t('recent')}</h3><div class="tw"><table><thead><tr>${['c_id','c_customer','c_product','c_status','c_amount'].map(k=>`<th>${t(k)}</th>`).join('')}</tr></thead><tbody>${S.orders.map(o=>`<tr><td><b>${o[0]}</b></td><td>${esc(o[1])}</td><td>${t(o[2])}</td><td><span class="pill ${o[3]}">${t(o[3])}</span></td><td>${money(o[4])}</td></tr>`).join('')}</tbody></table></div></div>`}

function ph(r){const n=t(r);return `<div class="card ph"><span class="ico big">${ic(NAV.find(x=>x[0]===r)[1])}</span><h1>${n}</h1><span class="badge">${t('soon')}</span><p class="mut">${t('ph_desc',{name:n})}</p>${r==='settings'?`<p class="mut">${t('ph_brand')}</p>`:''}<button class="btn pri" data-go="dashboard">${t('back')}</button></div>`}

function shell(){return `<div class="app ${st.menu?'open':''}"><aside class="side">${logo()}<nav>${NAV.map(([r,i])=>`<a href="#/${r}" data-go="${r}" class="${st.route===r?'on':''}" ${st.route===r?'aria-current="page"':''}>${ic(i)}<span>${t(r)}</span></a>`).join('')}</nav></aside><div class="ov" data-act="menu"></div>
<div class="main"><header><button class="icb mb" data-act="menu" aria-label="${t('menu')}">${ic('menu')}</button><b class="ht">${t(st.route)}</b><div class="hr">${langSw()}
<div class="nw"><button class="icb" data-act="notif" aria-label="${t('notifications')}">${ic('bell')}<i class="dot"></i></button>${st.notif?`<div class="dd"><b>${t('notifications')}</b><span class="badge">${t('sample')}</span>${S.notes.map(([k,v,i])=>`<div class="nt">${ic(i)}<span>${esc(t(k,v))}</span></div>`).join('')}</div>`:''}</div>
<div class="usr"><span class="av">${esc(st.user[0]||'A').toUpperCase()}</span><span class="un"><b>${esc(st.user)}</b><small>${t('admin')}</small></span><button class="icb" data-act="logout" aria-label="${t('logout')}" title="${t('logout')}">${ic('out')}</button></div></div></header>
<main>${st.route==='dashboard'?dash():ph(st.route)}</main></div></div>`}

function render(){const u=document.getElementById('u')?.value,w=document.getElementById('p')?.value,r=document.getElementById('r')?.checked;
 document.documentElement.lang=st.lang;document.title=brand.name;document.getElementById('root').innerHTML=st.auth?shell():login();
 if(!st.auth){if(u)document.getElementById('u').value=u;if(w)document.getElementById('p').value=w;if(r)document.getElementById('r').checked=true}}
const go=r=>{if(NAV.some(n=>n[0]===r)){st.route=r;st.menu=false;st.notif=false;if(location.hash!=='#/'+r)history.replaceState(null,'','#/'+r);render();scrollTo(0,0)}};
document.addEventListener('click',e=>{const el=e.target.closest('[data-go],[data-lang],[data-act]');
 if(!e.target.closest('.nw')&&st.notif){st.notif=false;render()}
 if(!el)return;const d=el.dataset;
 if(d.go){e.preventDefault();go(d.go)}
 else if(d.lang){st.lang=d.lang;try{localStorage.setItem('lang',d.lang)}catch{}render()}
 else if(d.act==='menu'){st.menu=!st.menu;render()}
 else if(d.act==='notif'){st.notif=!st.notif;render()}
 else if(d.act==='pw'){st.pw=!st.pw;const v=document.getElementById('p').value;render();document.getElementById('p').value=v}
 else if(d.act==='logout'){fetch('/api/logout',{method:'POST'}).finally(()=>{st.auth=false;st.err='';render()})}});
document.addEventListener('submit',async e=>{if(e.target.id!=='lf')return;e.preventDefault();
 const body={username:u.value.trim(),password:p.value,remember:r.checked};st.busy=true;st.err='';render();
 try{const res=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await res.json();
  if(res.ok){st.auth=true;st.user=j.user.name;go(location.hash.slice(2)||'dashboard')}else st.err=res.status===429?'err_rate':'err_cred'}
 catch{st.err='err_net'}st.busy=false;render()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(st.notif||st.menu)){st.notif=st.menu=false;render()}});
addEventListener('hashchange',()=>st.auth&&go(location.hash.slice(2)));
st.route=NAV.some(n=>n[0]===location.hash.slice(2))?location.hash.slice(2):'dashboard';
fetch('/api/me').then(r=>r.ok?r.json():null).then(j=>{if(j){st.auth=true;st.user=j.user.name}}).catch(()=>{}).finally(render);
