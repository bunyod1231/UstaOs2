const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const T=process.env.BOT_TOKEN,chats={},codes={},sessions=new Set();
const norm=p=>String(p||'').replace(/\D/g,'').slice(-9);
const tg=(m,b)=>fetch(`https://api.telegram.org/bot${T}/${m}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json());
const sendCode=p=>chats[p]&&codes[p]&&tg('sendMessage',{chat_id:chats[p],text:'UstaOS kodi: '+codes[p].code});
async function poll(offset=0){
  try{const d=await tg('getUpdates',{offset,timeout:30});
    for(const u of d.result||[]){offset=u.update_id+1;const m=u.message;if(!m)continue;
      if(m.contact&&m.contact.user_id===m.from.id){const p=norm(m.contact.phone_number);chats[p]=m.chat.id;await tg('sendMessage',{chat_id:m.chat.id,text:'Raqam ulandi.'});await sendCode(p)}
      else await tg('sendMessage',{chat_id:m.chat.id,text:'Raqamingizni ulashing',reply_markup:{keyboard:[[{text:'Raqamni ulashish',request_contact:true}]],resize_keyboard:true}})}
    if(!d.ok)await new Promise(r=>setTimeout(r,5000));
  }catch(e){await new Promise(r=>setTimeout(r,5000))}
  poll(offset)}
const api={
  'send-code':async({phone})=>{const p=norm(phone);if(!T||p.length<9)return;if(codes[p]&&Date.now()-codes[p].at<60000)return {};
    codes[p]={code:String(crypto.randomInt(1000,10000)),at:Date.now(),tries:0};await sendCode(p);return {}},
  verify:async({phone,code})=>{const c=codes[norm(phone)];if(!c||++c.tries>5||Date.now()-c.at>300000||c.code!==code)return;
    delete codes[norm(phone)];const token=crypto.randomUUID();sessions.add(token);return {token}},
  ready:async({token,phone,car})=>{const id=chats[norm(phone)];if(!sessions.has(token)||!id)return;
    await tg('sendMessage',{chat_id:id,text:String(car).slice(0,15)+' mashinangiz tayyor.'});return {}}};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.png':'image/png'};
http.createServer((req,res)=>{
  if(req.url.startsWith('/api/')){let b='';req.on('data',d=>{b+=d;if(b.length>2000)req.destroy()});
    req.on('end',async()=>{try{const n=req.url.slice(5),out=Object.hasOwn(api,n)&&await api[n](JSON.parse(b));res.writeHead(out?200:400);res.end(JSON.stringify(out||{}))}catch(e){res.writeHead(400);res.end('{}')}});return}
  const n=path.basename(req.url.split('?')[0])||'index.html';
  const f=path.join(__dirname,['index.html','manifest.json','sw.js','icon.png'].includes(n)?n:'index.html');
  fs.readFile(f,(e,d)=>{res.writeHead(e?404:200,{'Content-Type':types[path.extname(f)]||'text/plain'});res.end(e?'':d)})
}).listen(process.env.PORT||3000,()=>console.log('UstaOS ishga tushdi'));
if(T)poll();
