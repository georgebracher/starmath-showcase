/* Star Math service worker: stale-while-revalidate for assets, network-first for
   the page itself. Makes the app work offline (everything but the chat box) and
   satisfies Play/TWA expectations.
   Bump RT on any asset change: activate purges older sm-rt-* caches so a returning
   or installed user (incl. TWA, which runs Chrome's SW) can't get stuck on a stale
   app.js. The stale-while-revalidate handler below keeps assets fresh on its own,
   at most one load behind, so day-to-day changes propagate without a bump too. */
const RT = "sm-rt-v58";
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (ks) {
        return Promise.all(ks.filter(function (k) { return k.indexOf("sm-rt-") === 0 && k !== RT; })
          .map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});
self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.indexOf("/api/") === 0) return;
  if (url.pathname.indexOf("/starmath") !== 0) return;
  /* cache maintenance is AWAITED via e.waitUntil (audit 2026-07-22): detached
     writes could be killed with the worker mid-put, leaving a stale or torn
     cache that an immediate reload would serve. */
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request).then(function (r) {
        var c = r.clone();
        e.waitUntil(caches.open(RT).then(function (x) { return x.put(e.request, c); }));
        return r;
      }).catch(function () {
        return caches.match(e.request).then(function (m) { return m || caches.match("/starmath/"); });
      })
    );
    return;
  }
  /* stale-while-revalidate: serve the cached copy instantly if we have one, but
     always kick off a fetch to refresh the cache for next time. A returning user
     is at most one load behind, so shipped changes reach them without a hard bump. */
  e.respondWith(
    caches.match(e.request).then(function (m) {
      var net = fetch(e.request).then(function (r) {
        if (r.ok) {
          var c = r.clone();
          /* cache maintenance must never poison a good response (audit
             2026-07-31): a put/quota failure on a COLD miss used to reject this
             chain, and the catch below handed the page `undefined` instead of
             the fresh 200. Settle the maintenance either way, then return r. */
          return caches.open(RT).then(function (x) {
            return x.put(e.request, c).then(function () {
              /* the publish step stamps assets ?v=<epoch>: every deploy mints new keys,
                 so drop this pathname's OLD ?v= entries — otherwise the cache
                 grows per release AND an offline navigation could pair an old
                 index.html with new JS (mixed versions). */
              return x.keys().then(function (ks) {
                return Promise.all(ks.filter(function (req) {
                  var u = new URL(req.url);
                  return u.pathname === url.pathname && u.search !== url.search;
                }).map(function (req) { return x.delete(req); }));
              });
            });
          }).then(function () { return r; }, function () { return r; });
        }
        return r;
      }).catch(function () { return m; });
      /* keep the SW alive until the refresh lands even when the cached copy
         answered the page immediately */
      e.waitUntil(net.then(function () {}).catch(function () {}));
      return m || net;
    })
  );
});

/* ---- daily push (dark build 2026-07-07): the server sends an EMPTY tickle;
   the personalised line was precomputed on-device by the app and stashed in
   Cache Storage (/sm/push-notes). No chart data ever reaches the server. */
self.addEventListener("push", function (e) {
  e.waitUntil(
    caches.open("sm-store")
      .then(function (c) { return c.match("/sm/push-notes"); })
      .then(function (r) { return r ? r.json() : []; })
      .then(function (notes) {
        /* LOCAL date, to match the stash (people.js keys notes by local date).
           toISOString() is UTC and served Tokyo/Auckland yesterday's note. */
        var today = new Date().toLocaleDateString("en-CA");
        var note = (notes || []).filter(function (n) { return n.day === today; })[0];
        /* stale stash (app not opened in >7 days) falls back to a gentle nudge */
        return self.registration.showNotification(
          note ? note.title : "Star Math",
          {
            body: note ? note.body : "Your daily sky is ready.",
            icon: "/starmath/icons/icon-192.png",
            badge: "/starmath/icons/icon-192.png",
            tag: "sm-daily",              /* one a day: replace, never stack */
            data: { url: "/starmath/" }
          }
        );
      })
  );
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (ws) {
      for (var i = 0; i < ws.length; i++) {
        if (ws[i].url.indexOf("/starmath") >= 0) return ws[i].focus();
      }
      return clients.openWindow("/starmath/");
    })
  );
});
