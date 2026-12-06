import sharp from 'sharp';
import {writeFile,mkdir} from 'node:fs/promises';
const endpoint='https://qlfsmwvehigoildkuevq.supabase.co/functions/v1/farmconnect-api/appearance';
const settings=await fetch(endpoint,{signal:AbortSignal.timeout(20000)});
if(!settings.ok)throw Error('Cannot retrieve Ubulimi branding: '+settings.status);
const data=await settings.json();
const logo=data.appearance?.logo_url;
if(!logo||!logo.startsWith('https://'))throw Error('Publish the official system logo in Admin > Website appearance before building.');
const response=await fetch(logo,{signal:AbortSignal.timeout(30000)});
if(!response.ok)throw Error('Cannot download the published Ubulimi logo');
const bytes=Buffer.from(await response.arrayBuffer());
if(bytes.length>6000000)throw Error('Logo exceeds 6 MB');
const image=sharp(bytes,{limitInputPixels:25000000});
await mkdir('assets',{recursive:true});
await image.rotate().flatten({background:'#ffffff'}).trim({background:'#ffffff',threshold:18}).resize(880,880,{fit:'inside'}).extend({top:72,bottom:72,left:72,right:72,background:'#ffffff'}).resize(1024,1024,{fit:'contain',background:'#ffffff'}).removeAlpha().png().toFile('assets/icon.png');
console.log('Created Ubulimi launcher icon from the published system logo.');

// Keep the administrator's original lettering, proportions and signature intact.
await sharp(bytes,{limitInputPixels:25000000}).rotate().trim({threshold:12}).resize(1000,600,{fit:'inside',withoutEnlargement:true}).png().toFile('assets/wordmark.png');
