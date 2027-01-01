importScripts("https://www.gstatic.com/firebasejs/11.1.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.1.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyD7zSd65y4y5QP9sgwuNKd4pahRpvRtUEc",
  authDomain: "planner-2027-9c3b6.firebaseapp.com",
  projectId: "planner-2027-9c3b6",
  messagingSenderId: "678560645853",
  appId: "1:678560645853:web:cf2f367a1bedce01111134"
});

const messaging = firebase.messaging();
messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "بلانر 2027";
  const options = {
    body: payload.notification?.body || "لديك تذكير جديد.",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    data: payload.data || { url: "/" }
  };
  self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/";
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
    for (const client of windows) {
      if ("focus" in client) { client.navigate(url); return client.focus(); }
    }
    return clients.openWindow(url);
  }));
});
