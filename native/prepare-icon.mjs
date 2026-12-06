import sharp from 'sharp';
import {mkdir,writeFile} from 'node:fs/promises';
const endpoint='https://qlfsmwvehigoildkuevq.supabase.co/functions/v1/farmconnect-api/appearance';
const settings=await fetch(endpoint,{signal:AbortSignal.timeout(20000)});
if(!settings.ok)throw Error('Cannot retrieve Ubulimi branding: '+settings.status);
const {appearance:a}=await settings.json();
const iconUrl=a?.app_icon_url||a?.logo_url,launchUrl=a?.app_launch_logo_url||a?.logo_url||iconUrl;
const color=(x,f)=>/^#[0-9a-f]{6}$/i.test(x||'')?x:f;
const iconColor=color(a?.app_icon_color,'#e8efdb'),launchColor=color(a?.app_launch_color,'#f7f5eb');
async function download(url){if(!url||!url.startsWith('https://'))throw Error('Publish a system logo or app branding in the admin dashboard.');const response=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error('Cannot download branding image');const bytes=Buffer.from(await response.arrayBuffer());if(bytes.length>6000000)throw Error('Branding image exceeds 6 MB');return bytes;}
const iconBytes=await download(iconUrl),launchBytes=iconUrl===launchUrl?iconBytes:await download(launchUrl);
await mkdir('assets',{recursive:true});
await sharp(iconBytes,{limitInputPixels:25000000}).rotate().trim({threshold:12}).resize(850,850,{fit:'inside'}).flatten({background:iconColor}).resize(1024,1024,{fit:'contain',background:iconColor}).removeAlpha().png().toFile('assets/icon.png');
await sharp(launchBytes,{limitInputPixels:25000000}).rotate().trim({threshold:12}).resize(1000,1000,{fit:'inside',withoutEnlargement:true}).png().toFile('assets/wordmark.png');
await writeFile('assets/branding.json',JSON.stringify({launchUrl,launchColor,iconColor}));
const config=JSON.parse(await (await import('node:fs/promises')).readFile('app.json','utf8'));
config.expo.splash={image:'./assets/wordmark.png',resizeMode:'contain',backgroundColor:launchColor};
await writeFile('app.json',JSON.stringify(config,null,2));
console.log('Prepared separate phone icon and transparent startup artwork.');
