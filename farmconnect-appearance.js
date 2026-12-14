/* Ubulimi public appearance – published site preferences only. */
(()=>{
"use strict";
const API="https://qlfsmwvehigoildkuevq.supabase.co/functions/v1/farmconnect-api/appearance";
const DEFAULT={hero_image_url:"images/farms/7.webp",hero_color:"#194932",page_image_url:null,page_color:"#f6f8f5",hero_overlay:0.74};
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
 const logo=url(prefs.logo_url);
 const brandImage=document.querySelector('.fc-brand img');
 if(brandImage){
   brandImage.onerror=()=>{brandImage.onerror=null;brandImage.src='ubulimi-logo.png'};
   brandImage.src=logo||'ubulimi-logo.png';
 }
 const story=document.querySelector('.ub-story-photo');if(story){const photo=url(prefs.story_image_url);story.style.backgroundImage=photo?'url('+JSON.stringify(photo)+')':'none';story.hidden=!photo}
 const marketHead=document.querySelector('.fc-market-intro');if(marketHead){const photo=url(prefs.marketplace_image_url);let img=marketHead.querySelector('.ub-market-banner');if(photo){if(!img){img=document.createElement('img');img.className='ub-market-banner';img.alt='';img.style.cssText='width:100%;max-height:220px;object-fit:cover;border-radius:12px;grid-column:1/-1';marketHead.prepend(img)}img.src=photo;img.onerror=()=>img.remove()}else img?.remove()}
 for(const element of document.querySelectorAll('[data-ub-photo]')){const photo=url(prefs[element.dataset.ubPhoto]);element.hidden=!photo;element.style.backgroundImage=photo?'url('+JSON.stringify(photo)+')':'none';}
 const heroEl=document.querySelector(".fc-home-hero");
 if(heroEl){
  const photo=(!prefs.hero_image_url||prefs.hero_image_url===DEFAULT.hero_image_url||/images\/maize.jpg/.test(prefs.hero_image_url))?new URL("images/farms/7.webp",location.href).href:url(prefs.hero_image_url);
  heroEl.style.backgroundColor=hero;
  const rgb=toRgb(hero);
  const dark=Math.max(.62,overlay), light=Math.max(.12,overlay*.28);
  const shade=amount=>Math.round((dark+(light-dark)*amount)*1000)/1000;
  const stops=[[0,0],[18,.08],[38,.32],[62,.68],[82,.92],[100,1]]
    .map(([percent,amount])=>'rgba('+rgb+','+shade(amount)+') '+percent+'%').join(',');
  const picture=photo?'url('+JSON.stringify(photo)+')':'none';
  const background=photo?.includes('images/farms/7.webp')?'var(--farm-img-7,'+picture+')':picture;
  heroEl.style.backgroundImage=photo?'linear-gradient(90deg,'+stops+'),'+background:'none';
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