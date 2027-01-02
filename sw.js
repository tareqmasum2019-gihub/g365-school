/* Keeps the last good copy of the student page, so a weak connection opens it instead of the app's old built-in page.
   Only the page itself is handled. Everything else (audio, books, version.txt, the food site) goes straight to the network. */
const C="g365-page-v1", ROOT=new URL("./",self.location).pathname, KEY=ROOT+"index.html", WAIT=8000;
self.addEventListener("install",e=>{ e.waitUntil(fetch(KEY,{cache:"no-cache"}).then(r=>r.ok?caches.open(C).then(c=>c.put(KEY,r)):0).catch(()=>{}).then(()=>self.skipWaiting())); });
self.addEventListener("activate",e=>{ e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.mode!=="navigate"||e.request.method!=="GET"||u.origin!==self.location.origin||(u.pathname!==ROOT&&u.pathname!==KEY)) return;
  const net=fetch(e.request).then(async r=>{ if(!r.ok) throw new Error("http "+r.status); const k=r.clone(); await caches.open(C).then(c=>c.put(KEY,k)).catch(()=>{}); return r; });
  e.waitUntil(net.catch(()=>{}));
  e.respondWith((async()=>{
    const old=await caches.match(KEY); if(!old) return net;
    return Promise.race([net.catch(()=>old),new Promise(ok=>setTimeout(()=>ok(old),WAIT))]);
  })());
});
