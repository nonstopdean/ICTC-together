/* ICTC 함께 · 폰 알림 수신 (앱이 닫혀 있어도 알림을 띄움)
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
firebase.messaging();   // 알림 표시는 Firebase가 알아서 처리
// 알림을 누르면 앱을 열거나 이미 열린 앱으로 이동
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL("./", self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    const w = list.find(c => c.url.startsWith(url));
    return w ? w.focus() : clients.openWindow(url);
  }));
});
