self.addEventListener('push', (event) => {
  if (!event.data) {
    return;
  }

  const payload = event.data.json();
  const notification = payload.notification ?? {};
  const data = payload.data ?? {};

  event.waitUntil(
    self.registration.showNotification(notification.title ?? 'ITShare', {
      body: notification.body ?? 'Un nouveau fichier a été partagé.',
      icon: notification.icon ?? '/favicon.png',
      tag: notification.tag,
      data
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const route = event.notification.data?.route ?? '/';
  const target = new URL(route, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(
      (windows) => {
        const existingWindow = windows.find(
          (client) => new URL(client.url).origin === self.location.origin
        );

        if (existingWindow) {
          return existingWindow.navigate(target).then(() => existingWindow.focus());
        }

        return self.clients.openWindow(target);
      }
    )
  );
});
