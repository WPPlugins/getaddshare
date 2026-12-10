(() => {
  const config = window.GetaddshareAdmin
  const frame = document.getElementById('getaddshare-studio-frame')
  if (!config || !frame || !config.appOrigin) return

  function send(type, payload = {}) {
    frame.contentWindow?.postMessage({ type, ...payload }, config.appOrigin)
  }

  window.addEventListener('message', async (event) => {
    if (event.source !== frame.contentWindow || event.origin !== config.appOrigin) return
    const message = event.data
    if (!message || typeof message !== 'object') return

    if (message.type === 'getaddshare:ready') {
      send('getaddshare:init', { state: config.state, locale: config.locale })
      return
    }

    if (message.type !== 'getaddshare:save') return
    const state = message.state
    const widgets = message.widgets
    if (!state || typeof state !== 'object' || !widgets || typeof widgets !== 'object') {
      send('getaddshare:saved', { ok: false })
      return
    }

    const body = new URLSearchParams({
      action: 'getaddshare_save',
      nonce: config.nonce,
      state: JSON.stringify(state),
      widgets: JSON.stringify(widgets),
    })

    try {
      const response = await fetch(config.ajaxUrl, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body,
      })
      const result = await response.json()
      const ok = response.ok && result?.success === true
      if (ok) config.state = state
      send('getaddshare:saved', { ok })
    } catch {
      send('getaddshare:saved', { ok: false })
    }
  })
})()
