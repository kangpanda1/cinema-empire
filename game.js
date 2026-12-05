"use strict";
const FILMS=[
 {n:"Kucing Oren",e:"🐱",m:1,c:0},
 {n:"Komedi Garing",e:"😂",m:1.4,c:25000},
 {n:"Cinta Segitiga",e:"💔",m:2,c:250000},
 {n:"Action Meledak",e:"💥",m:3,c:2500000},
 {n:"Horor Tengah Malam",e:"👻",m:4.5,c:25000000},
 {n:"Blockbuster Kota",e:"🦸",m:7,c:250000000},
 {n:"Sci-Fi Galaksi",e:"🚀",m:11,c:2500000000},
 {n:"Epos Legenda",e:"⚔️",m:18,c:25000000000}
];
const NSCR=6;
const SCR_UNLOCK=[0,50000,600000,7200000,86000000,1040000000];
const SCR_BASE=[2,6.4,20.5,65.5,210,672];
const UPGR={
 pop:{n:"Popcorn",e:"🍿",d:"+10% pendapatan per level",c:15000,g:1.9},
 soda:{n:"Soda Manis",e:"🥤",d:"+12% pendapatan per level",c:100000,g:2.0},
 mark:{n:"Promosi",e:"📣",d:"+5% okupansi per level (maks 100%)",c:80000,g:2.2},
 tek:{n:"Teknisi",e:"🔧",d:"harga semua upgrade -3% per level",c:500000,g:2.5}
};
const MILES=[
 {t:10000,n:"Milestone: 10 ribu terkumpul! 🎉"},
 {t:1000000,n:"Milestone: jutaan pertama! 💰"},
 {t:100000000,n:"Milestone: bioskopmu terkenal se-kota! 🌟"},
 {t:10000000000,n:"Milestone: raja bioskop se-negeri! 👑"},
 {t:1000000000000,n:"Milestone: legenda layar lebar! 🏆"}
];
const KEY="cinemaEmpireSave_v1";
let S=defaultState();
function defaultState(){
 return {money:0,lifetime:0,screens:[{u:1,l:1},{u:0,l:0},{u:0,l:0},{u:0,l:0},{u:0,l:0},{u:0,l:0}],
  film:0,owned:[1,0,0,0,0,0,0,0],pop:0,soda:0,mark:0,tek:0,promoEnd:0,promoCd:0,last:Date.now(),rate:0,mile:0};
}
function load(){
 try{const raw=localStorage.getItem(KEY);if(!raw)return;const d=JSON.parse(raw);
  S=Object.assign(defaultState(),d);
  const elapsed=Math.min((Date.now()-(d.last||Date.now()))/1000,12*3600);
  if(elapsed>60&&d.rate>0){const earn=d.rate*0.5*elapsed;S.money+=earn;S.lifetime+=earn;
   setTimeout(()=>toast("Selagi tutup "+fmtTime(elapsed)+" masuk "+fmt(earn),6000),600);}
 }catch(e){console.warn("load fail",e);}
}
function save(){S.last=Date.now();S.rate=rate();try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
function fmt(x){
 if(!isFinite(x))return"∞";
 if(x<1000)return Math.floor(x).toString();
 const tiers=[[1e18,"Ki"],[1e15,"Kd"],[1e12,"T"],[1e9,"M"],[1e6,"jt"],[1e3,"rb"]];
 for(const[t,s]of tiers){if(x>=t){let v=x/t;let str=v>=100?Math.round(v).toString():v>=10?v.toFixed(1):v.toFixed(2);return str.replace(".",",")+" "+s;}}
 return Math.floor(x).toString();
}
function fmtTime(sec){sec=Math.floor(sec);const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;
 return(h>0?h+" jam ":"")+(m>0?m+" menit ":"")+(h>0?"":s+" detik");}
function costMul(){return Math.pow(0.97,S.tek);}
function occ(){return Math.min(1,0.55+0.05*S.mark);}
function snackMult(){return 1+0.10*S.pop+0.12*S.soda;}
function filmMult(){return FILMS[S.film].m;}
function promoActive(){return Date.now()<S.promoEnd;}
function screenIncome(i){
 if(!S.screens[i].u)return 0;
 return SCR_BASE[i]*S.screens[i].l*filmMult()*snackMult()*occ();
}
function rate(){let r=0;for(let i=0;i<NSCR;i++)r+=screenIncome(i);if(promoActive())r*=2;return r;}
function scrUpCost(i){return Math.ceil(20000*Math.pow(6,i)*Math.pow(1.55,S.screens[i].l)*costMul());}
function upCost(k){return Math.ceil(UPGR[k].c*Math.pow(UPGR[k].g,S[k])*costMul());}
let refs={scr:[],up:{},film:[]};
const $=id=>document.getElementById(id);
function buildLayar(){
 const box=$("layar");box.innerHTML="";refs.scr=[];
 for(let i=0;i<NSCR;i++){
  const card=document.createElement("div");card.className="card";
  card.innerHTML='<div class="row"><span class="ttl">🎬 Layar '+(i+1)+'</span><span class="lvl" id="sl'+i+'"></span></div>'+
   '<div class="sub" id="si'+i+'"></div>'+
   '<button class="buy" id="sb'+i+'" onclick="scrBtn('+i+')"></button>';
  box.appendChild(card);
  refs.scr.push({lvl:$("sl"+i),inc:$("si"+i),btn:$("sb"+i)});
 }
}
function buildKantin(){
 const box=$("kantin");box.innerHTML="";
 for(const k of Object.keys(UPGR)){
  const u=UPGR[k];
  const card=document.createElement("div");card.className="card";
  card.innerHTML='<div class="row"><span class="ttl">'+u.e+" "+u.n+'</span><span class="lvl" id="ul'+k+'"></span></div>'+
   '<div class="sub">'+u.d+'</div>'+
   '<button class="buy" id="ub'+k+'" onclick="buyUp(\''+k+'\')"></button>';
  box.appendChild(card);refs.up[k]={lvl:$("ul"+k),btn:$("ub"+k)};
 }
}
function buildFilm(){
 const box=$("film");box.innerHTML="";refs.film=[];
 FILMS.forEach((f,i)=>{
  const card=document.createElement("div");card.className="card";
  card.innerHTML='<div class="row"><span class="ttl">'+f.e+" "+f.n+'</span><span class="lvl" id="fl'+i+'"></span></div>'+
   '<div class="sub">Bonus pendapatan ×'+String(f.m).replace(".",",")+'</div>'+
   '<button class="buy" id="fb'+i+'" onclick="filmBtn('+i+')"></button>';
  box.appendChild(card);refs.film.push({lvl:$("fl"+i),btn:$("fb"+i)});
 });
}
function scrBtn(i){
 if(!S.screens[i].u){
  if(S.money>=SCR_UNLOCK[i]){S.money-=SCR_UNLOCK[i];S.screens[i]={u:1,l:1};toast("Layar "+(i+1)+" dibuka! 🎬");}
 }else{
  const c=scrUpCost(i);
  if(S.money>=c){S.money-=c;S.screens[i].l++;toast("Layar "+(i+1)+" naik ke level "+S.screens[i].l);}
 }
 update();
}
function buyUp(k){
 const c=upCost(k);
 if(S.money>=c){S.money-=c;S[k]++;toast(UPGR[k].n+" level "+S[k]);update();}
}
function filmBtn(i){
 if(!S.owned[i]){
  if(S.money>=FILMS[i].c){S.money-=FILMS[i].c;S.owned[i]=1;toast("Hak tayang \""+FILMS[i].n+"\" dibeli!");}
 }else{S.film=i;toast("Sekarang tayang: "+FILMS[i].e+" "+FILMS[i].n);}
 update();
}
function promo(){
 if(Date.now()<S.promoCd)return;
 S.promoEnd=Date.now()+30000;S.promoCd=Date.now()+120000;
 toast("PROMO KILAT! Pendapatan 2x selama 30 detik 📣");update();
}
function resetGame(){
 if(!confirm("Hapus semua progres dan mulai dari nol?"))return;
 localStorage.removeItem(KEY);S=defaultState();toast("Progres direset. Selamat datang kembali, pemilik bioskop!");update();
}
let tab="layar";
function showTab(t){tab=t;for(const x of["layar","kantin","film","tentang"]){$(x).style.display=x===t?"block":"none";}
 for(const b of document.querySelectorAll(".tabbtn"))b.classList.remove("on");
 $("tb-"+t).classList.add("on");update();}
function toast(msg,ms){
 const box=$("toasts");const d=document.createElement("div");d.className="toast";d.textContent=msg;box.appendChild(d);
 setTimeout(()=>{d.classList.add("out");setTimeout(()=>d.remove(),400);},ms||3000);
}
function update(){
 $("money").textContent="Rp "+fmt(S.money);
 $("rate").textContent="+"+fmt(rate())+"/detik"+(promoActive()?" 📣2x":"");
 $("occ").textContent="Okupansi "+Math.round(occ()*100)+"%";
 const f=FILMS[S.film];$("marquee").textContent="SEDANG TAYANG: "+f.e+" "+f.n.toUpperCase()+"  •  ";
 for(let i=0;i<NSCR;i++){
  const r=refs.scr[i],st=S.screens[i];
  if(!st.u){r.lvl.textContent="terkunci";r.inc.textContent="Buka layar baru buat nambah income";
   const c=SCR_UNLOCK[i];r.btn.textContent="Buka Layar — Rp "+fmt(c);r.btn.disabled=S.money<c;}
  else{r.lvl.textContent="Level "+st.l;r.inc.textContent="+"+fmt(screenIncome(i))+"/detik";
   const c=scrUpCost(i);r.btn.textContent="Upgrade — Rp "+fmt(c);r.btn.disabled=S.money<c;}
 }
 for(const k of Object.keys(UPGR)){
  const r=refs.up[k];r.lvl.textContent="Level "+S[k];
  const c=upCost(k);r.btn.textContent="Beli — Rp "+fmt(c);r.btn.disabled=S.money<c;
 }
 FILMS.forEach((f,i)=>{
  const r=refs.film[i];
  if(!S.owned[i]){r.lvl.textContent="belum dibeli";
   r.btn.textContent="Beli Hak Tayang — Rp "+fmt(f.c);r.btn.disabled=S.money<f.c;r.btn.classList.remove("onfilm");}
  else{r.lvl.textContent=i===S.film?"TAYANG":"siap";
   r.btn.textContent=i===S.film?"Sedang Tayang ✓":"Tayangkan";r.btn.disabled=i===S.film;
   r.btn.classList.toggle("onfilm",i===S.film);}
 });
 const now=Date.now();
 const pb=$("promo");
 if(now<S.promoEnd){pb.textContent="📣 PROMO AKTIF "+Math.ceil((S.promoEnd-now)/1000)+"s";pb.disabled=true;pb.classList.add("hot");}
 else if(now<S.promoCd){pb.textContent="📣 Promo siap "+Math.ceil((S.promoCd-now)/1000)+"s";pb.disabled=true;pb.classList.remove("hot");}
 else{pb.textContent="📣 Promo Kilat (2x, 30 detik)";pb.disabled=false;pb.classList.remove("hot");}
 while(S.mile<MILES.length&&S.lifetime>=MILES[S.mile].t){toast(MILES[S.mile].n,5000);S.mile++;}
}
let lastTick=Date.now();
setInterval(()=>{
 const now=Date.now();const dt=Math.min((now-lastTick)/1000,2);lastTick=now;
 const inc=rate()*dt;S.money+=inc;S.lifetime+=inc;update();
},200);
setInterval(save,5000);
window.addEventListener("beforeunload",save);
document.addEventListener("visibilitychange",()=>{if(document.hidden)save();});
load();buildLayar();buildKantin();buildFilm();showTab("layar");update();
