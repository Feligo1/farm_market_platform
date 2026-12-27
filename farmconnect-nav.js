/* Shared, accessible Ubulimi navigation */
(() => {
 'use strict';
 /* Keep navigation available to keyboard users and while a menu is open. */
  function installScrollHeader(header) {
    if (!header) return;

    header.setAttribute('data-scroll-header', '');
    const style = document.createElement('style');
    style.textContent = `
      body :is(#fc-global-nav,header)[data-scroll-header] {
        background: #f7fbf3f5 !important;
        border-bottom: 1px solid #ffffffad !important;
        box-shadow: 0 6px 24px #102f2514 !important;
        transform: translate3d(0,0,0);
        transition: transform 320ms cubic-bezier(.2,.75,.25,1), opacity 240ms ease !important;
      }
      @supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))) {
        body :is(#fc-global-nav,header)[data-scroll-header] {
          background: rgba(246,251,242,.72) !important;
          -webkit-backdrop-filter: blur(22px) saturate(145%) !important;
          backdrop-filter: blur(22px) saturate(145%) !important;
        }
      }
      body :is(#fc-global-nav,header)[data-scroll-header][data-scroll-hidden] {
        transform: translate3d(0,calc(-100% - 20px),0);
        opacity: 0;
        pointer-events: none;
      }
      @media (prefers-reduced-motion: reduce) {
        body :is(#fc-global-nav,header)[data-scroll-header] { transition: none !important; }
      }
    `;
    document.head.append(style);

    const scrollTop = () => {
      const root = document.scrollingElement || document.documentElement;
      return Math.max(0, Math.min(window.scrollY, root.scrollHeight - root.clientHeight));
    };
    const reveal = () => header.removeAttribute('data-scroll-hidden');
    let previous = scrollTop();
    let distance = 0;
    let scheduled = false;

    const update = () => {
      scheduled = false;
      const position = scrollTop();
      const delta = position - previous;
      previous = position;

      if (position <= 12 || header.matches(':focus-within') || header.querySelector('[aria-expanded="true"], details[open]')) {
        reveal();
        distance = 0;
        return;
      }
      if (!delta) return;

      distance = Math.sign(delta) === Math.sign(distance) ? distance + delta : delta;
      if (distance <= -8) reveal();
      if (distance >= 12 && position > header.offsetHeight) {
        header.setAttribute('data-scroll-hidden', '');
      }
    };

    header.addEventListener('focusin', reveal);
    window.addEventListener('pageshow', () => {
      previous = scrollTop();
      distance = 0;
      reveal();
    });
    window.addEventListener('scroll', () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(update);
    }, { passive: true });
  }
 function init(){
  if (document.body.dataset.field === 'app') {
   const appHeader = document.querySelector('body > header');
   if (appHeader) installScrollHeader(appHeader);
   return;
  }
 const css=document.createElement('link');css.rel='stylesheet';css.href='ubulimi-motion.css?v=1';document.head.append(css);

  if(document.getElementById('fc-global-nav'))return;
  const page=(location.pathname.split('/').pop()||'index.html').toLowerCase();
  const simple=['login.html','register.html','profile.html','admin.html'].includes(page);
  if(simple)document.body.classList.add('fc-simple-page');
  const nav=document.createElement('nav');
  nav.id='fc-global-nav';nav.className='fc-global-nav';nav.setAttribute('aria-label','Main navigation');
  const inner=document.createElement('div');inner.className='fc-nav-inner';
  const brand=document.createElement('a');brand.href='index.html';brand.className='fc-brand';
  brand.innerHTML='<img src="ubulimi-logo.webp" alt="Ubulimi" fetchpriority="high" style="display:block;width:clamp(61px,8vw,78px);height:auto;object-fit:contain">';
  const menu=document.createElement('button');menu.type='button';menu.className='fc-mobile-toggle';
  menu.setAttribute('aria-label','Open navigation');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-controls','fc-nav-links');
  menu.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>Menu</span>';
  const top=document.createElement('div');top.className='fc-nav-top';top.append(brand,menu);
  const links=document.createElement('div');links.id='fc-nav-links';links.className='fc-nav-links';
  const items=[['index.html','Home'],['prices.html','Prices'],['find-buyers.html','Marketplace'],['match.html','Find a match'],['news.html','News']];
  const extras=[['livestock.html','Livestock hub'],['profit-calculator.html','Profit calculator'],['price-watch.html','Price watch'],['farmer-guide.html','Farmer guide'],['post-listing.html','Post listing'],['feedback.html','Give feedback'],['app.html','Open mobile app']];
  const makeLink=(url,label)=>{
    const a=document.createElement('a');a.href=url;a.textContent=label;
    if(page===url){a.classList.add('fc-current');a.setAttribute('aria-current','page')}
    return a;
  };
  for(const [url,label] of items)links.append(makeLink(url,label));
  const more=document.createElement('details');more.className='fc-nav-more';
  if(extras.some(([url])=>url===page))more.classList.add('fc-more-current');
  const summary=document.createElement('summary');summary.textContent='More tools';
  const moreLinks=document.createElement('div');moreLinks.className='fc-nav-more-links';
  for(const [url,label] of extras)moreLinks.append(makeLink(url,label));
  more.append(summary,moreLinks);links.append(more);
  inner.append(top,links);nav.append(inner);
  document.body.insertBefore(nav,document.body.firstChild);

  installScrollHeader(nav);
  if(!simple){
   const style=document.createElement('style');style.textContent=`
   .fc-global-nav{box-shadow:0 5px 20px #213d2c0b!important;border-bottom:1px solid #cbd9cc!important}
   .fc-global-nav .fc-brand{display:flex!important;align-items:center;flex-shrink:0}.fc-global-nav .fc-brand img{max-height:69px!important;object-fit:contain}
   .fc-global-nav .fc-nav-more-links{border-radius:12px!important}
   .fc-redesign .fc-hero-aside,.fc-redesign .fc-home-price-card,.fc-redesign .fc-service{border-radius:12px!important;box-shadow:0 4px 16px #193f2609}
   .fc-redesign .fc-table-wrap,.fc-redesign .fc-chart-wrap{border-radius:12px!important}
   .fc-global-nav a:focus-visible,.fc-global-nav button:focus-visible,.fc-global-nav summary:focus-visible{outline:3px solid #609878;outline-offset:2px}
   @supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){
    .fc-global-nav{background:#f6faf3e6!important;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}
    .fc-global-nav .fc-nav-more-links{background:#f7faf5ed!important;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
   }
   @media(max-width:720px){.fc-global-nav .fc-nav-more-links{backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none}}
   `;document.head.append(style);
  }
  document.addEventListener('click',event=>{if(!nav.contains(event.target)){more.open=false;nav.classList.remove('fc-mobile-expanded');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open navigation')}});
  links.addEventListener('click',event=>{if(event.target.closest('a')){more.open=false;nav.classList.remove('fc-mobile-expanded');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open navigation')}});

  menu.addEventListener('click',()=>{
   const expanded=menu.getAttribute('aria-expanded')==='true';
   menu.setAttribute('aria-expanded',String(!expanded));menu.setAttribute('aria-label',expanded?'Open navigation':'Close navigation');
   nav.classList.toggle('fc-mobile-expanded',!expanded);
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){nav.classList.remove('fc-mobile-expanded');menu.setAttribute('aria-expanded','false')}});

 }
 // Cache only public pages on repeat visits. Admin screens and remote market APIs are never cached.
 if(document.body?.dataset.field !== 'app' && 'serviceWorker' in navigator && location.protocol==='https:'){
   window.addEventListener('load',()=>navigator.serviceWorker.register('service-worker.js').catch(()=>{}),{once:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();