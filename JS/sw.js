// ======================================================
// PetTok - Service Worker 
// ======================================================
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// Chegou um push do servidor 
self.addEventListener('push', e => {
    let d = {};
    try { d = e.data ? e.data.json() : {}; }
    catch { d = { body: e.data && e.data.text() }; }

    e.waitUntil((async () => {

        const abertas = await clients.matchAll({ type: 'window', includeUncontrolled: true });
        const jaVendo = abertas.some(c =>
            c.visibilityState === 'visible' && c.focused && (
                c.url.includes('notificacoes.html') ||
                (d.tipo === 'message' && d.de &&
                 c.url.includes('chat.html') && c.url.includes('usuario=' + d.de))
            )
        );
        if (jaVendo) return;

        await self.registration.showNotification(d.title || 'PetTok 🐾', {
            body: d.body || '',
            icon: d.icon || 'IMG/logo.png',
            badge: 'IMG/logo.png',
            tag: d.tag || undefined,          
            vibrate: [120, 60, 120],
            data: { url: d.url || 'notificacoes.html' }
        });
    })());
});

// Ao tocar na notificação, abre/foca o app na tela certa
self.addEventListener('notificationclick', e => {
    e.notification.close();
    const url = new URL(
        (e.notification.data && e.notification.data.url) || 'notificacoes.html',
        self.registration.scope
    ).href;

    e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async list => {
        for (const c of list) {
            if ('focus' in c) {
                try { await c.navigate(url); } catch {}
                return c.focus();
            }
        }
        return clients.openWindow(url);
    }));
});

self.addEventListener('pushsubscriptionchange', e => {
    e.waitUntil(clients.matchAll({ includeUncontrolled: true }).then(list =>
        list.forEach(c => c.postMessage({ type: 'resubscribe' }))
    ));
});