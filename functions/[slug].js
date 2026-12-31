/* Gives each listing page its own link preview (WhatsApp, etc). Runs on Cloudflare Pages. */
import {OLD} from "./_data.js";
export const SHEET="https://docs.google.com/spreadsheets/d/1sbdty2O9NxyGsnHgysCsyttSWrO5SHfkzoMVy5MCG0U/gviz/tq?tqx=out:csv&headers=1";
export const clean=t=>String(t||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
export function csv(t){const out=[];let row=[],v="",q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c!=='"')v+=c;else if(t[i+1]==='"'){v+='"';i++}else q=false}else if(c==='"')q=true;else if(c===","){row.push(v);v=""}else if(c==="\n"){row.push(v.replace(/\r$/,""));out.push(row);row=[];v=""}else v+=c}if(v||row.length){row.push(v);out.push(row)}return out}
export const rename=p=>{p.category=OLD[String(p.category||"").trim().toLowerCase()]||p.category};
/* same page links as the website makes */
export function links(l){const used=new Set(["about","faq","join","browse"]);
l.forEach(p=>{const k=clean(p["page link"]);p.link=k&&!used.has(k)?k:"";if(p.link)used.add(p.link)});
l.filter(p=>!p.link).forEach(p=>{const n=clean(p.name)||"pro",c=clean(p.category),a=clean(String(p.area||"").split(",")[0]);
const base=[n,[n,c].join("-"),[n,c,a].filter(Boolean).join("-")];let k=base.find(x=>x&&!used.has(x)),i=2;while(!k){if(!used.has(base[2]+"-"+i))k=base[2]+"-"+i;i++}p.link=k;used.add(k)})}
/* "Accountants" -> "Accountant" for one person */
const PL="electricians|plumbers|carpenters|painters|masons|tile workers|key makers|locksmiths|property brokers|fabricators|gardeners|doctors|child specialists|skin doctors|dentists|nurses|clinics|pharmacies|physiotherapists|counsellors|chiropractors|vets|tutors|trainers|music teachers|dance teachers|yoga instructors|book sellers|caterers|chefs|home chefs|food brands|distributors|bakers|restaurants|drivers|travel agents|tailors|beauticians|mehendi artists|barbers|boutiques|fashion designers|makeup artists|jewellers|decorators|photographers|videographers|event planners|event halls|artists|musicians|grocers|water suppliers|accountants|tax consultants|consultants|lawyers|notaries|motor vehicle agents|interior designers|graphic designers|architects|journalists|writers|content creators|translators|social media managers|web developers|app developers|social workers|ngos".split("|");
const one=c=>{const k=String(c||"").trim().toLowerCase();if(!PL.includes(k))return c||"";return String(c).trim().replace(/ies$/i,m=>k==="pharmacies"||k==="notaries"?"y":m).replace(/s$/i,"")};
export async function onRequestGet({request,params,next,env}){
const res=await next(),slug=String(params.slug).toLowerCase();
if(slug.includes(".")||["about","faq","join","browse"].includes(slug)||!(res.headers.get("content-type")||"").includes("text/html"))return res;
try{
const r=await fetch(SHEET,{cf:{cacheTtl:300,cacheEverything:true}});if(!r.ok)return res;
const [head,...rows]=csv(await r.text()),h=head.map(x=>x.trim().toLowerCase());
const list=rows.map(row=>Object.fromEntries(h.map((k,i)=>[k,(row[i]||"").trim()]))).filter(p=>p.name);list.forEach(rename);links(list);
const p=list.find(x=>x.link===slug);if(!p)return res;
const origin=new URL(request.url).origin;
let image=origin+"/preview.jpg",wide=true;
const has=async path=>((await env.ASSETS.fetch(new URL(path,origin))).headers.get("content-type")||"").startsWith("image/");
if(await has("/card-"+slug+".png"))image=origin+"/card-"+slug+".png?v=1";
else if(await has("/cards/"+slug+".jpg"))image=origin+"/cards/"+slug+".jpg?v=2";
else if(p.photo){image=/^https:\/\//i.test(p.photo)?p.photo:origin+"/photos/"+encodeURIComponent(p.photo);wide=false}
const work=one((p.headline||p.category).split("·")[0].trim()),near=String(p.area||"").split(",")[0].trim(),title=p.name+" | "+work+(near?", "+near:""),
desc=work+(p.services?" · "+p.services.replace(/\s*;\s*/g,", "):"")+(p.area?" · "+p.area:"")+" · Call or WhatsApp on CityPros";
const set=v=>({element(e){e.setAttribute("content",v)}}),drop={element(e){e.remove()}};
let w=new HTMLRewriter().on("title",{element(e){e.setInnerContent(title+" | CityPros")}})
.on('meta[property="og:title"]',set(title)).on('meta[property="og:description"]',set(desc))
.on('meta[name="description"]',set(desc)).on('meta[property="og:url"]',set(origin+"/"+slug))
.on("head",{element(e){e.append('<link rel="canonical" href="'+origin+"/"+slug+'">',{html:true})}})
.on('meta[property="og:image"]',set(image));
if(!wide)w=w.on('meta[property="og:image:width"]',drop).on('meta[property="og:image:height"]',drop).on('meta[name="twitter:card"]',set("summary"));
return w.transform(res);
}catch(e){return res}}
