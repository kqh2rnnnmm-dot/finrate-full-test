const build = {"release": "0.2.0-review.194", "id": "70f10d57432fbb3a", "changes": ["Компактная клавиатура и быстрые категории", "Подтверждение отмены и плавная шторка"]};
const scope = self.registration.scope;
const prefix = 'finrate-full-restart:'+scope+':';
const cacheName = prefix+build.id;
const assets = new Map(Object.entries({"manifest.webmanifest": "cbcf410e0260c60938913f1229f5a0e3c6007e9bb4ea63040694004560b672ba", "icon-192.png": "d114a1bf9f6f2c63ac2a7f35df8ebccd9e1274b53352d2d688034a3608a706ed", "icon-512.png": "5185974cd5b36ac1398047dc32de9b369998619e8ac302d554735c037bf4a6b5", "apple-touch-icon.png": "a92a6c21c28270a0e378988ca9d62d5e59c76844f36172ca9c9ce24ba09f8702", "entry-grain.png": "4aecb6ac8e43081183e9d2888fd40ee2ae36389ac8e5bd97d67c9ed6b05d7d48", "entry-grip-light.webp": "c620ffd809cd102d7f54bab0b3ca6bb7d88ff39527e6a87f4b5ec72dec221e3b", "entry-grip-dark.webp": "ec366e8e90d3ebb0d0ead6bdc6551ae7e05742edd8743296dde83321cab695dd", "lite-app-70f10d57432fbb3a.js": "72eb26f28713b1b7be27f956cc7ec60a5e32e403151681a0ffda21d3533ab6fb", "lite-styles-70f10d57432fbb3a.css": "af28b754fe0113c29d3f7d4ca599c98e3ab80708e06d70473c449b37a0e96a67", "boot-70f10d57432fbb3a.js": "2975f10260730183b7413dce39e5a8044287de209dcd4e164b23648e6e679089", "app-70f10d57432fbb3a.js": "a721a8416c9254ae58ebbb93217480daf6f35ac129e44648d029d4254f3ce8eb", "styles-70f10d57432fbb3a.css": "b6ee07610ff4c9018535e5e4b93667fdb058fa4347d70fe488bc31b7e0ceb73f", "index.html": "382ce21f81fd5f574f6a4926537f875d91a5e980accab9bb64f0124b92750a9d", "compat.js": "98deeb04045afab6d016b4d60385d0906875bf4a76c8f110b72824675a91ed1f"}).map(([path,hash])=>[new URL(path,scope).href,hash]));
const index = new URL('index.html',scope).href;

// The browser may activate a waiting worker when the last tab closes.
// Keep serving the user's chosen snapshot until explicit confirmation.
const stateKey=new URL('selected-build',scope).href;
const store=()=>caches.open('finrate-choice:'+scope);
async function selected(){
 const response=await (await store()).match(stateKey);
 return response?response.text():null;
}
async function select(name){
 await (await store()).put(stateKey,new Response(name));
}
async function verified(url,expected){
    const response = await fetch(url,{cache:'no-store',redirect:'error'});
    if(!response.ok)throw new Error('FinRate asset unavailable');
    const bytes = await response.clone().arrayBuffer();
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    const actual = Array.from(hash,byte=>byte.toString(16).padStart(2,'0')).join('');
    if(actual!==expected)throw new Error('FinRate asset version mismatch');

    return response;
}

async function precache() {
  const cache = await caches.open(cacheName);
  const responses = await Promise.all([...assets].map(async ([url,expected])=>{
    const response=await verified(url,expected);
    return [url,response];
  }));
  // Install only succeeds when every response belongs to this build.
  await Promise.all(responses.map(([url,response])=>cache.put(url,response)));
}

self.addEventListener('install',event=>{
  event.waitUntil(precache().catch(async error=>{
    await caches.delete(cacheName);
    throw error;
  }));
});

self.addEventListener('message',event=>{
  if(event.data?.type==='FINRATE_BUILD_INFO')event.ports[0]?.postMessage(build);
  if(event.data?.type==='FINRATE_APPLY_UPDATE'&&event.data.id===build.id){
    event.waitUntil(select(cacheName).then(async()=>{
      if(self.registration.waiting)await self.skipWaiting();
      event.ports[0]?.postMessage('ready');
    }));
  }
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys();
    let keep=await selected();
    if(!keep||!names.includes(keep)){
      keep=names.filter(n=>n.startsWith(prefix)&&n!==cacheName).at(-1)||cacheName;
      await select(keep);
    }
    await self.clients.claim();
    // Keep snapshots until the new worker has become the controller.
    for(const name of await caches.keys()){
      if(name.startsWith(prefix)&&name!==cacheName&&name!==keep)await caches.delete(name);
    }
  })());
});

self.addEventListener('fetch',event=>{
  const {request}=event;
  if(request.method!=='GET'||!request.url.startsWith(scope))return;
  const navigation=request.mode==='navigate';
  const path=new URL(request.url).pathname;
  if(navigation&&path!==new URL(scope).pathname&&path!==new URL(index).pathname)return;
  const url=navigation ? index : request.url;
  if(!assets.has(url)&&!/[a-f0-9]{16}\.(css|js)$/.test(path))return;
  event.respondWith((async()=>{
    try{
      const keep=await selected().catch(()=>null);
      if(keep&&keep!==cacheName&&keep.startsWith(prefix)){
        const old=await caches.open(keep);
        const hit=await old.match(url);
        if(hit){
          // Review 170 confirms an already active worker via sessionStorage
          // and a reload. Translate that one legacy handshake before boot.
          if(path.endsWith('/boot-d3413947c3f344b2.js')){
            const bridge=`(()=>{
              let confirmed=false;
              try{confirmed=sessionStorage.getItem('finrate-confirmed-update')===${JSON.stringify(build.id)}}catch{}
              if(confirmed&&navigator.serviceWorker.controller){
                const channel=new MessageChannel();
                channel.port1.onmessage=()=>location.reload();
                navigator.serviceWorker.controller.postMessage({type:'FINRATE_APPLY_UPDATE',id:${JSON.stringify(build.id)}},[channel.port2]);
                return;
              }
              ${await hit.text()}
            })();`;
            return new Response(bridge,{headers:{'Content-Type':'text/javascript;charset=utf-8','Cache-Control':'no-store'}});
          }
          if(!navigation)return hit;
          const html=await hit.clone().text();
          const id=html.match(/data-build="([a-f0-9]{16})"/)?.[1];
          if(id&&(await Promise.all(['boot-','app-','lite-app-','styles-','lite-styles-'].map(k=>old.match(new URL(k+id+(k.includes('styles')?'.css':'.js'),scope).href)))).every(Boolean))return hit;
        }
      }
      if(!assets.has(url))return fetch(request);
      const cache=await caches.open(cacheName).catch(()=>null);
      async function load(key){
        const hit=await cache?.match(key).catch(()=>null);
        if(hit){
          try{
            const bytes=await hit.clone().arrayBuffer();
            const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),byte=>byte.toString(16).padStart(2,'0')).join('');
            if(hash===assets.get(key))return hit;
          }catch{}
        }
        const response=await verified(key,assets.get(key));
        if(cache)await cache.put(key,response.clone()).catch(()=>{});
        return response;
      }
      if(navigation){
        const critical=[...assets.keys()].filter(k=>k===index||/\.(css|js)$/.test(k));
        const responses=await Promise.all(critical.map(load));
        return responses[critical.indexOf(index)];
      }
      return await load(url);
    }catch{
      if(!navigation)return Response.error();
      return new Response('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FinRate</title><main style="font:18px system-ui;padding:20vh 7vw;text-align:center"><h2>FinRate</h2>Не удалось загрузить приложение. Проверьте интернет и повторите запуск. Если ошибка осталась, закройте все окна FinRate и откройте снова. Не удаляйте приложение.<p><a href="./">Повторить загрузку</a></p></main></html>',{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}});
    }
  })());
});
