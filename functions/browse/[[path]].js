/* Gives each profession and area page its own title for Google and WhatsApp. */
import {clean} from "../[slug].js";
import {AREAS} from "../_data.js";
export async function onRequestGet({request,params,next}){
const res=await next();
if(!(res.headers.get("content-type")||"").includes("text/html"))return res;
const [c,a]=[].concat(params.path||[]).map(clean);if(!c)return res;
const small=["and","of"],name=c==="fmcg-distributors"?"FMCG Distributors":c.split("-").map((w,i)=>i&&small.includes(w)?w:w[0].toUpperCase()+w.slice(1)).join(" ");
const area=a&&AREAS.find(x=>clean(x[0])===a),where=area?area[0]:"Kolkata";
const title=name+" in "+where+(area?", Kolkata":""),desc="Find "+name.toLowerCase()+" in "+where+" with phone and WhatsApp on CityPros.";
const url=new URL(request.url).origin+"/browse/"+c+(area?"/"+a:"");
const set=v=>({element(e){e.setAttribute("content",v)}});
return new HTMLRewriter().on("title",{element(e){e.setInnerContent(title+" | CityPros")}})
.on('meta[property="og:title"]',set(title)).on('meta[property="og:description"]',set(desc)).on('meta[name="description"]',set(desc)).on('meta[property="og:url"]',set(url))
.on("head",{element(e){e.append('<link rel="canonical" href="'+url+'">',{html:true})}}).transform(res)}
