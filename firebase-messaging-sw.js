/* ICTC 함께 · 폰 알림 수신 + 빠른 실행 (앱을 폰에 저장해 두고 바로 띄움)
   이 파일은 index.html과 같은 폴더(저장소 맨 위)에 올려 주세요. */
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");
firebase.initializeApp({
  apiKey: "AIzaSyCswfYlGjuzBacttpx9zprfucwdr2fXP28",
  authDomain: "ictc-together.firebaseapp.com",
  projectId: "ictc-together",
  appId: "1:741564454402:web:6c0fad5c9c73cce53b791b",
  messagingSenderId: "741564454402"
});
firebase.messaging(); // 알림 표시는 Firebase가 알아서 처리

// 알림을 누르면 앱을 열거나 이미 열린 앱으로 이동
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL("./", self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    const w = list.find(c => c.url.startsWith(url));
    return w ? w.focus() : clients.openWindow(url);
  }));
});

/* ---------- 빠른 실행 ----------
   · 앱 화면(index.html): 폰에 저장된 것을 바로 띄우고, 뒤에서 새 버전을 받아 둠 → 바뀌었으면 앱에 "새 버전" 알림
   · Firebase 프로그램·글꼴: 버전이 고정된 파일이라 한 번 받으면 계속 폰에서 꺼내 씀
   · 일정 데이터(Firestore)·알림 서버·날씨: 건드리지 않음 (항상 실시간) */
const SHELL = "ictc-shell-v1", LIB = "ictc-lib-v1";
const SCOPE = new URL("./", self.registration.scope).href;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("ictc-") && k !== SHELL && k !== LIB) await caches.delete(k);
  await clients.claim();
})()));

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // 앱 화면
  if (req.mode === "navigate" && req.url.startsWith(SCOPE)) { e.respondWith(shell(e)); return; }
  // 아이콘·매니페스트
  if (url.href.startsWith(SCOPE) && /\.(png|webmanifest)$/.test(url.pathname)) { e.respondWith(cacheFirst(req, SHELL)); return; }
  // Firebase 프로그램 (버전 고정) · 글꼴
  if ((url.host === "www.gstatic.com" && url.pathname.startsWith("/firebasejs/")) || url.host === "fonts.gstatic.com" || url.host === "fonts.googleapis.com") {
    e.respondWith(cacheFirst(req, LIB)); return;
  }
});

async function cacheFirst(req, name) {
  const c = await caches.open(name), hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === "opaque") c.put(req, res.clone()).catch(() => {});
  return res;
}

async function shell(e) {
  const c = await caches.open(SHELL), key = SCOPE; // ?v=… 같은 주소 꼬리는 무시하고 한 벌만 저장
  const hit = await c.match(key);
  const oldP = hit ? hit.clone().text() : Promise.resolve(null); // 화면에 넘기기 전에 미리 읽어 둠
  const fresh = fetch(SCOPE, { cache: "no-cache" }).then(async res => {
    if (!res.ok) return res;
    const copy = res.clone(), txt = await res.clone().text();
    const old = await oldP;
    await c.put(key, copy);
    if (old !== null && old !== txt) { // 새 버전 → 열려 있는 앱에 알려 줌
      (await clients.matchAll({ type: "window" })).forEach(w => w.postMessage({ type: "ictc-update" }));
    }
    return res;
  });
  if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
  try { return await fresh; } catch (err) { return new Response("오프라인입니다. 인터넷 연결 후 다시 열어 주세요.", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } }); }
}
