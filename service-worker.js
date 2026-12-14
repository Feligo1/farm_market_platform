/* Ubulimi lightweight offline shell. No authentication or API responses are cached. */
const CACHE="farmconnect-public-shell-v17";
const SHELL=["./field/harvest.css?v=1","./maize/outlook.json","./field/design.css?v=3","./field/market.js","./maize/forecast.css","./photography.html","./images/farms/0.webp","./images/farms/1.webp","./images/farms/2.webp","./images/farms/3.webp","./images/farms/4.webp","./images/farms/6.webp","./images/farms/7.webp","./images/farms/8.webp",
 "./","./app.html","./mobile-app.css","./mobile-app.js","./ubulimi-logo.png","./manifest.json","./index.html","./ubulimi-home.css","./ubulimi-motion.css","./ubulimi-produce.js","./assets/produce/maize.svg","./assets/produce/rice.svg","./assets/produce/wheat.svg","./assets/produce/beans.svg","./assets/produce/groundnuts.svg","./assets/produce/tomato.svg","./assets/produce/onion.svg","./assets/produce/roots.svg","./assets/produce/vegetables.svg","./assets/produce/cattle.svg","./assets/produce/goat.svg","./assets/produce/pig.svg","./assets/produce/chicken.svg","./assets/produce/eggs.svg","./assets/produce/fish.svg","./assets/produce/milk.svg","./assets/produce/fruit.svg","./assets/produce/oil.svg","./assets/produce/tractor.svg","./assets/produce/generic.svg","./images/maize.jpg","./prices.html","./find-buyers.html","./post-listing.html",
 "./match.html","./profit-calculator.html","./farmer-guide.html","./news.html","./livestock.html","./feedback.html",
 "./farmconnect-redesign.css","./farmconnect-mobile.css","./farmconnect-nav.js","./farmconnect-appearance.js"
];
const PUBLIC_PATHS=new Set(SHELL.map(item=>new URL(item,self.registration.scope).pathname));
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await Promise.allSettled(SHELL.map(path=>cache.add(new Request(path,{cache:"reload"}))));
  await self.skipWaiting();
 })());
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith("farmconnect-public-shell-")&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener("fetch",event=>{
 const req=event.request;
 if(req.method!=="GET")return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 if(!PUBLIC_PATHS.has(url.pathname))return; // never cache admin/login or personal data.
 event.respondWith((async()=>{
  try{
   const response=await fetch(req);
   if(response.ok && response.type==="basic"){
    const cache=await caches.open(CACHE);await cache.put(req,response.clone());
   }
   return response;
  }catch{
   const cache=await caches.open(CACHE);const cached=await cache.match(req,{ignoreSearch:true});
   if(cached)return cached;
   return Response.error();
  }
 })());
});
