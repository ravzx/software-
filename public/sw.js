// Service worker mínimo: torna o app instalável. Sem cache offline na v1
// (os dados precisam estar sempre atualizados).
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
