(function () {
  var URL_ = '/mh-vaade'
  try { if (localStorage.getItem('mh-oma-seade') === '1') return } catch (e) {}
  if (navigator.webdriver) return
  var ee = 0
  try { ee = Intl.DateTimeFormat().resolvedOptions().timeZone === 'Europe/Tallinn' ? 1 : 0 } catch (e) {}
  var viimane = null
  function saada(e, x) {
    var ref = ''
    if (e === 'vaade' && viimane === null && document.referrer) {
      try { ref = new URL(document.referrer).hostname } catch (er) {}
    }
    var utm = ''
    if (e === 'vaade') { var q = /[?&](utm_source|fbclid|gclid)=([^&]*)/.exec(location.search); if (q) utm = q[1] === 'fbclid' ? 'facebook' : q[1] === 'gclid' ? 'google-reklaam' : decodeURIComponent(q[2]) }
    var keha = JSON.stringify({ e: e, p: location.pathname, x: x || '', r: ref, u: utm.slice(0, 40), c: ee, m: innerWidth < 768 ? 1 : 0 })
    try {
      if (!(navigator.sendBeacon && navigator.sendBeacon(URL_, keha))) fetch(URL_, { method: 'POST', body: keha, keepalive: true }).catch(function () {})
    } catch (er) {}
  }
  function vaade() {
    if (viimane === location.pathname) return
    saada('vaade'); viimane = location.pathname
  }
  function algus() {
    if (document.visibilityState === 'hidden') { document.addEventListener('visibilitychange', algus, { once: true }); return }
    vaade()
  }
  algus()
  var push = history.pushState
  history.pushState = function () { var r = push.apply(this, arguments); setTimeout(vaade, 50); return r }
  addEventListener('popstate', function () { setTimeout(vaade, 50) })
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null
    if (!a) return
    var h = a.href
    if (/^tel:/i.test(h)) saada('telefon')
    else if (/^mailto:/i.test(h)) saada('e-kiri')
    else if (/gumroad\.com/i.test(h)) saada('ostunupp', h.split('?')[0].split('/').pop())
    else if (/\.(pdf|mp3|epub|zip)([?#]|$)/i.test(h)) saada('allalaadimine', h.split(/[?#]/)[0].split('/').pop())
  }, true)
  document.addEventListener('submit', function (ev) { var f = ev.target; saada('vorm', f && f.getAttribute ? (f.getAttribute('name') || f.id || '') : '') }, true)
})()
