import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
import { renderAlert } from './mail/render.mjs';
const root = new URL('./mail/',import.meta.url);
const { version, build } = JSON.parse(readFileSync('generated/inbox.json','utf8'));
const read = file => readFileSync(new URL(file,root));
const alert = renderAlert(read('template.html').toString(),{version,build,time:Date.now(),test:true});
const images = [
  { id: 'coast@nouri', type: 'image/jpeg', file: 'coast-header.jpg' },
  { id: 'shield@nouri', type: 'image/png', file: 'shield.png' }
];
let html = alert.html;
for(const item of images){
  item.base64=read(item.file).toString('base64');
  html=html.replace('cid:'+item.id, 'data:'+item.type+';base64,'+item.base64);
}
mkdirSync('generated',{recursive:true});
writeFileSync('generated/email-test.html',html);
writeFileSync('generated/email-test.json',JSON.stringify({...alert,images}));
console.log(alert.subject);
