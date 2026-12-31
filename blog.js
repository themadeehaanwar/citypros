const SHEET="https://docs.google.com/spreadsheets/d/1sbdty2O9NxyGsnHgysCsyttSWrO5SHfkzoMVy5MCG0U/gviz/tq?tqx=out:csv&headers=1";
const clean=t=>String(t||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
function csv(t){const out=[];let row=[],v="",q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c!=='"')v+=c;else if(t[i+1]==='"'){v+='"';i++}else q=false}else if(c==='"')q=true;else if(c===","){row.push(v);v=""}else if(c==="\n"){row.push(v.replace(/\r$/,""));out.push(row);row=[];v=""}else v+=c}if(v||row.length){row.push(v);out.push(row)}return out}
/* same page links as the website makes */
function links(l){const used=new Set(["about","faq","join","browse"]);
l.forEach(p=>{const k=clean(p["page link"]);p.link=k&&!used.has(k)?k:"";if(p.link)used.add(p.link)});
l.filter(p=>!p.link).forEach(p=>{const n=clean(p.name)||"pro",c=clean(p.category),a=clean(String(p.area||"").split(",")[0]);
const base=[n,[n,c].join("-"),[n,c,a].filter(Boolean).join("-")];let k=base.find(x=>x&&!used.has(x)),i=2;while(!k){if(!used.has(base[2]+"-"+i))k=base[2]+"-"+i;i++}p.link=k;used.add(k)})}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const PL="electricians|plumbers|carpenters|painters|masons|tile workers|key makers|locksmiths|property brokers|fabricators|gardeners|doctors|child specialists|skin doctors|dentists|nurses|clinics|pharmacies|physiotherapists|counsellors|chiropractors|vets|tutors|trainers|music teachers|dance teachers|yoga instructors|book sellers|caterers|chefs|home chefs|food brands|bakers|restaurants|drivers|travel agents|tailors|beauticians|mehendi artists|barbers|boutiques|fashion designers|makeup artists|jewellers|decorators|photographers|videographers|event planners|event halls|artists|musicians|grocers|water suppliers|accountants|tax consultants|consultants|lawyers|notaries|motor vehicle agents|interior designers|graphic designers|architects|journalists|writers|content creators|translators|social media managers|web developers|app developers|social workers|ngos".split("|");
const one=c=>{const k=String(c||"").trim().toLowerCase();if(!PL.includes(k))return c||"";return String(c).trim().replace(/ies$/i,m=>k==="pharmacies"||k==="notaries"?"y":m).replace(/s$/i,"")};
const still=matchMedia("(prefers-reduced-motion:reduce)").matches;
/* offer price switches back by itself */
if(Date.now()>=Date.parse("2027-02-01T00:00:00+05:30")){document.querySelectorAll(".offer").forEach(e=>e.remove());document.querySelectorAll(".price").forEach(e=>e.textContent="₹99")}
if("IntersectionObserver" in window){const io=new IntersectionObserver(a=>a.forEach(x=>{if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target)}}),{threshold:.08});document.querySelectorAll(".box,.post,.step,.cta").forEach(e=>{e.classList.add("rv");io.observe(e)})}
function slide(el){if(still||el.scrollWidth<=el.clientWidth+4)return;const n=el.children.length;
[...el.children].forEach(c=>{const d=c.cloneNode(true);d.setAttribute("aria-hidden","true");d.querySelectorAll("a").forEach(a=>a.tabIndex=-1);el.append(d)});
let pos=0,hold=0,last=0;const stop=ms=>hold=performance.now()+ms;
["pointerdown","touchstart","touchmove","wheel","focusin"].forEach(ev=>el.addEventListener(ev,()=>stop(3500),{passive:true}));
el.addEventListener("mousemove",()=>stop(600));
const tick=t=>{const dt=Math.min(t-last,50);last=t;const w=el.children[n].offsetLeft-el.children[0].offsetLeft;
if(t<hold)pos=el.scrollLeft;else{pos+=dt*.035;if(pos>=w)pos-=w;el.scrollLeft=pos}requestAnimationFrame(tick)};requestAnimationFrame(tick)}
const cars=[...document.querySelectorAll("[data-cats]")];
if(cars.length)fetch(SHEET).then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{const [head,...rows]=csv(t),h=head.map(x=>x.trim().toLowerCase());
const list=rows.map(row=>Object.fromEntries(h.map((k,i)=>[k,(row[i]||"").trim()]))).filter(p=>p.name);links(list);
const yes=p=>/^(yes|y|true)$/i.test(p.verified)?1:0;
cars.forEach(el=>{const cats=el.dataset.cats.split("|");const found=list.filter(p=>cats.includes(p.category.toLowerCase())).map(p=>[p,Math.random()]).sort((a,b)=>yes(b[0])-yes(a[0])||a[1]-b[1]).map(x=>x[0]);
if(!found.length){el.closest("section").hidden=true;return}
el.innerHTML=found.slice(0,14).map(p=>{let d=p.phone.replace(/\D/g,"");if(d.length===10)d="91"+d;
const src=/^https:\/\//i.test(p.photo)?p.photo:p.photo?"/photos/"+encodeURIComponent(p.photo):"";
return `<div class="pc"><div class="av${/#logo$/.test(src)?" lg":""}"${src?` style="background-image:url(&quot;${esc(encodeURI(decodeURI(src)))}&quot;)"`:""}>${src?"":esc(p.name[0].toUpperCase())}</div><strong><a href="/${p.link}">${esc(p.name)}</a></strong><small>${esc(one(p.category))} · ${esc(p.area.split(",")[0]||"Kolkata")}</small>${d?`<div class="row"><a href="tel:+${d}">Call</a><a class="wa" href="https://wa.me/${d}">WhatsApp</a></div>`:""}</div>`}).join("");slide(el)})}).catch(()=>cars.forEach(el=>el.closest("section").hidden=true));

/* Back returns to where you came from, when that was on CityPros */
document.querySelector("a.back")?.addEventListener("click",e=>{if(document.referrer.startsWith(location.origin+"/")&&history.length>1){e.preventDefault();history.back()}});
