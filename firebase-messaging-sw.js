// Affiche les notifications « Au menu aujourd'hui » envoyées par la fonction planifiée.
self.addEventListener('push', event => {
    let payload = {};
    try { payload = event.data.json(); } catch (e) { /* message vide ou illisible */ }
    const data = payload.data || {};
    event.waitUntil(self.registration.showNotification(data.title || 'LilyTracker', {
        body: data.body || '',
        icon: 'lily-tracker-violet.png',
        tag: data.tag || 'menu-du-jour'
    }));
});

self.addEventListener('notificationclick', event => {
    event.notification.close();
    event.waitUntil(self.clients.openWindow(self.registration.scope));
});
