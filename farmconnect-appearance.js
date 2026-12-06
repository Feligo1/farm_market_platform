/* Ubulimi public appearance – published site preferences only. */
(()=>{
"use strict";
const API="https://qlfsmwvehigoildkuevq.supabase.co/functions/v1/farmconnect-api/appearance";
const DEFAULT={hero_image_url:"https://feligo1.github.io/farm_market_platform/images/maize.jpg",hero_color:"#194932",page_image_url:null,page_color:"#f6f8f5",hero_overlay:0.74};
const hex=v=>typeof v==="string"&&/^#[\da-f]{6}$/i.test(v);
const url=v=>{if(!v)return null;try{const u=new URL(v,location.href);return u.protocol==="https:"?u.href:null}catch{return null}};
function apply(input={}){
 const prefs={...DEFAULT,...input};
 const page=hex(prefs.page_color)?prefs.page_color:DEFAULT.page_color;
 const hero=hex(prefs.hero_color)?prefs.hero_color:DEFAULT.hero_color;
 const overlay=Math.max(.35,Math.min(.90,Number(prefs.hero_overlay)||.74));
 const toRgb=code=>[1,3,5].map(i=>parseInt(code.slice(i,i+2),16)).join(",");
 document.documentElement.style.setProperty("--fc-bg",page);
 document.documentElement.style.setProperty("--fc-canvas",page);
 document.documentElement.style.setProperty("--bg-primary",page);
 document.documentElement.style.setProperty("--admin-bg",page);
 const body=document.body;
 body.style.backgroundColor=page;
 const bg=url(prefs.page_image_url);
 body.style.backgroundImage=bg?"linear-gradient(rgba("+toRgb(page)+",.88),rgba("+toRgb(page)+",.88)),url("+JSON.stringify(bg)+")":"none";
 body.style.backgroundSize=bg?"cover":"";
 body.style.backgroundAttachment=bg?"fixed":"";
 body.style.backgroundPosition=bg?"center":"";
 const logo=url(prefs.logo_url);const brand=document.querySelector('.fc-brand');if(brand){let img=brand.querySelector('.ub-admin-logo');if(logo){if(!img){img=document.createElement('img');img.className='ub-admin-logo';img.alt='Ubulimi';img.style.cssText='max-height:50px;max-width:180px;object-fit:contain';brand.prepend(img)}img.src=logo;img.onload=()=>{for(const child of brand.children)if(child!==img)child.hidden=true};img.onerror=()=>{img.remove();for(const child of brand.children)child.hidden=false}}else{img?.remove();for(const child of brand.children)child.hidden=false}}
 const story=document.querySelector('.ub-story-photo');if(story){const photo=url(prefs.story_image_url);story.style.backgroundImage=photo?'url('+JSON.stringify(photo)+')':'none';story.hidden=!photo}
 const marketHead=document.querySelector('.fc-market-intro');if(marketHead){const photo=url(prefs.marketplace_image_url);let img=marketHead.querySelector('.ub-market-banner');if(photo){if(!img){img=document.createElement('img');img.className='ub-market-banner';img.alt='';img.style.cssText='width:100%;max-height:220px;object-fit:cover;border-radius:12px;grid-column:1/-1';marketHead.prepend(img)}img.src=photo;img.onerror=()=>img.remove()}else img?.remove()}
 for(const element of document.querySelectorAll('[data-ub-photo]')){const photo=url(prefs[element.dataset.ubPhoto]);element.hidden=!photo;element.style.backgroundImage=photo?'url('+JSON.stringify(photo)+')':'none';}
 const heroEl=document.querySelector(".fc-home-hero");
 if(heroEl){
  const photo=url(prefs.hero_image_url);
  heroEl.style.backgroundColor=hero;
  heroEl.style.backgroundImage=photo?"linear-gradient(90deg,rgba("+toRgb(hero)+","+Math.max(.62,overlay)+") 0%,rgba("+toRgb(hero)+","+Math.max(.36,overlay*.65)+") 48%,rgba("+toRgb(hero)+","+Math.max(.12,overlay*.28)+") 100%),url("+JSON.stringify(photo)+")":"none";
  heroEl.style.backgroundPosition="center";
  heroEl.style.backgroundSize="cover";
 }
}
async function load(){
 apply();
 try{const response=await fetch(API,{headers:{Accept:"application/json"}});
 if(!response.ok)return;const json=await response.json();if(json.success&&json.appearance)apply(json.appearance);
 }catch{ /* A published page must remain readable when settings API is unavailable. */ }
}
window.FarmConnectAppearance={apply,load};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",load);else load();
})();