/* 17차 (2026-12-26): 주소로 들어오면 「저장해 둔 옛 화면」이 먼저 뜨던 문제
   → 게임방 입구 화면(HTML)만은 인터넷에서 먼저 받고, 2.5초 안에 못 받거나 비행기 모드면 저장해 둔 화면으로
   (저장해 둔 화면은 저장해 둔 코드와 짝이 맞아서 오프라인 실행은 예전과 같음)
   dist/sw.js 가 맨 처음에 importScripts 로 불러옴. 놀이 기록(localStorage·IndexedDB)은 건드리지 않음 */
;(function () {
  var WAIT = 2500
  var scope = new URL(self.registration.scope).pathname
  var ENTRY = [scope, scope + 'index.html', scope + 'hyeong/', scope + 'hyeong/index.html', scope + 'dong/', scope + 'dong/index.html']
  function saved(path) {
    var key = path.slice(-1) === '/' ? path + 'index.html' : path
    return caches.keys().then(function (names) {
      var n = names.filter(function (x) { return x.indexOf('precache') >= 0 })[0]
      return n ? caches.open(n).then(function (c) { return c.match(key, { ignoreSearch: true }) }) : undefined
    })
  }
  function fresh(path) {
    return fetch(path + '?v=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' }).then(function (r) {
      if (!r.ok || r.redirected) throw new Error('nav ' + r.status)
      return r.text().then(function (t) {
        if (t.indexOf('id="root"') < 0) throw new Error('nav other') /* 와이파이 로그인 화면 같은 엉뚱한 답 */
        return new Response(t, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } })
      })
    })
  }
  self.addEventListener('fetch', function (e) {
    var r = e.request
    if (r.mode !== 'navigate' || r.destination === 'iframe') return
    var u = new URL(r.url)
    if (u.origin !== self.location.origin || ENTRY.indexOf(u.pathname) < 0) return
    e.stopImmediatePropagation()
    e.respondWith(saved(u.pathname).then(function (old) {
      if (!old) return fetch(r)
      if (u.searchParams.has('saved')) return old /* 새 코드를 받다가 끊겼을 때: 저장해 둔 것으로 */
      return Promise.race([
        fresh(u.pathname).catch(function () { return old }),
        new Promise(function (res) { setTimeout(function () { res(old) }, WAIT) }),
      ])
    }))
  })
})()
