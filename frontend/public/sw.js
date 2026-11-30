// Minimalny service worker: przeglądarka wymaga go, żeby zaproponować
// instalację aplikacji na ekranie głównym. Niczego nie zapisuje w pamięci
// urządzenia - każde żądanie idzie zwykłą drogą do sieci, więc aplikacja
// zawsze pokazuje świeże dane z backendu (bez trybu offline).

// Nowa wersja pliku zaczyna działać od razu, bez czekania na zamknięcie kart
self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
)

// Pusta obsługa żądań: nie wołamy respondWith, więc przeglądarka
// pobiera wszystko sama, tak jak bez service workera
self.addEventListener("fetch", () => {})
