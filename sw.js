const build = {"release":"0.2.0-test.29","id":"a372b380800b8475"};
const scope = self.registration.scope;
const prefix = 'finrate-full-restart:'+scope+':';
const cacheName = prefix+build.id;
const assets = new Map(Object.entries({"manifest.webmanifest":"cbcf410e0260c60938913f1229f5a0e3c6007e9bb4ea63040694004560b672ba","icon-192.png":"02de571ad2d51f9c5ad3e7025d69c3757144326731163ecfe9a76b7fb13bcfa4","icon-512.png":"dc5ebe3e204b64dfeb6585959145d7823c5db9e9af7e3fe45ef00a43bb9a0c0b","apple-touch-icon.png":"b5885c943dfa178c5b7043b35c80cb0f13b3ddc34f7f4085663bf9eac5d1e46d","entry-grain.png":"4aecb6ac8e43081183e9d2888fd40ee2ae36389ac8e5bd97d67c9ed6b05d7d48","entry-grip-light.webp":"c620ffd809cd102d7f54bab0b3ca6bb7d88ff39527e6a87f4b5ec72dec221e3b","entry-grip-dark.webp":"ec366e8e90d3ebb0d0ead6bdc6551ae7e05742edd8743296dde83321cab695dd","lite-app-a372b380800b8475.js":"427b8e8484179cc3fe9c0e8802bdc458633f63714207d34d759a9d3e71a46210","lite-styles-a372b380800b8475.css":"64bb061ce2f5a44d20a4414ede990a8b048b70b88f3c28835cf9088fb5e8b434","boot-a372b380800b8475.js":"dc53ce90ddc0aa5a839c3a28aa11309d89229657299a7cc41244c0fb77c59b46","app-a372b380800b8475.js":"a5c8b261b3809178b5636a97b8c9f0489e2c8d6f2e0304db15fa1e11972aa207","styles-a372b380800b8475.css":"068f3b303179b658ff639ebca5359c5006b670e2887a74473104a4c11d684858","index.html":"2d56cc419481a58162291a9178c5edc10b5ae9651579119bfaef549f07ad7a80"}).map(([path,hash])=>[new URL(path,scope).href,hash]));
const index = new URL('index.html',scope).href;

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
    event.waitUntil(self.skipWaiting());
  }
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    await self.clients.claim();
    // Keep snapshots until the new worker has become the controller.
    for(const name of await caches.keys()){
      if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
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
  if(!assets.has(url))return;
  event.respondWith((async()=>{
    try{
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
