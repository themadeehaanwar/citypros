/* The list Google reads: built from the public sheet, so new people are added by themselves. */
import {SHEET,clean,csv,links,rename} from "./[slug].js";
import {AREAS} from "./_data.js";
export async function onRequestGet({request,next,env}){
try{
const origin=new URL(request.url).origin;
const r=await fetch(SHEET,{cf:{cacheTtl:300,cacheEverything:true}});if(!r.ok)return next();
const [head,...rows]=csv(await r.text()),h=head.map(x=>x.trim().toLowerCase());
const list=rows.map(row=>Object.fromEntries(h.map((k,i)=>[k,(row[i]||"").trim()]))).filter(p=>p.name);list.forEach(rename);links(list);
const old=await (await env.ASSETS.fetch(new URL("/sitemap.xml",origin))).text();
const urls=new Set([...old.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1].trim()));
const base="https://citypros.in/",n={};
list.forEach(p=>{urls.add(base+p.link);const c=clean(p.category);if(!c)return;urls.add(base+"browse/"+c);
const t=String((p.area||"")+" "+(p.address||"")).toLowerCase(),pins=(t.match(/\b700\s?\d{3}\b/g)||[]).map(x=>x.replace(/\s/,""));
AREAS.forEach(a=>{if([a[0].toLowerCase(),...a[4].split(",")].some(w=>t.includes(w))||pins.some(x=>a[3].split(",").includes(x))){const k=c+"/"+clean(a[0]);n[k]=(n[k]||0)+1}})});
Object.keys(n).filter(k=>n[k]>1).forEach(k=>urls.add(base+"browse/"+k));
return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...urls].map(u=>"<url><loc>"+u+"</loc></url>").join("\n")+"\n</urlset>\n",{headers:{"content-type":"application/xml; charset=utf-8","cache-control":"public, max-age=3600"}});
}catch(e){return next()}}
