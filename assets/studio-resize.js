(() => {
  const expectedOrigin = window.GetaddshareStudioOrigin
  if (!expectedOrigin) return
  window.addEventListener('message', (event) => {
    const frame = document.getElementById('getaddshare-studio-frame')
    if (!frame || event.origin !== expectedOrigin || event.source !== frame.contentWindow) return
    if (!event.data || event.data.type !== 'getaddshare:studio-resize') return
    const height = Number(event.data.height)
    if (!Number.isFinite(height)) return
    frame.style.height = `${Math.min(4000, Math.max(320, Math.ceil(height)))}px`
  })
})()
