(() => {
  const config = window.GetaddshareFrontend
  if (!config?.appOrigin) return

  const frames = Array.from(document.querySelectorAll('iframe[data-getaddshare-widget="1"]'))
  const mobileQuery = window.matchMedia('(max-width: 639px)')
  const coarseQuery = window.matchMedia('(pointer: coarse)')
  const isMobile = () => mobileQuery.matches || coarseQuery.matches
  const analyticsReady = config.analyticsEnabled === true && typeof config.analyticsEndpoint === 'string' && config.analyticsEndpoint !== ''
  const hasAnalyticsConsent = () => {
    if (typeof window.getaddshareAnalyticsConsent !== 'function') return false
    try {
      return window.getaddshareAnalyticsConsent() === true
    } catch {
      return false
    }
  }
  const sendAnalytics = (payload) => {
    if (!analyticsReady || !hasAnalyticsConsent()) return
    fetch(config.analyticsEndpoint, {
      method: 'POST',
      credentials: 'omit',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => {})
  }
  const initializeAnalytics = () => {
    if (!analyticsReady || frames.length === 0) return
    let pageViewSent = false
    const sendPageView = () => {
      if (pageViewSent || !hasAnalyticsConsent()) return
      pageViewSent = true
      sendAnalytics({ event: 'page_view', channel: 'site' })
    }
    sendPageView()
    window.addEventListener('getaddshare:analytics-consent', sendPageView)

    let activeSince = null
    let visibleDuration = 0
    let durationSent = false
    const syncVisibleDuration = () => {
      if (!hasAnalyticsConsent()) {
        activeSince = null
        visibleDuration = 0
        return
      }
      if (document.visibilityState === 'visible') {
        if (activeSince === null) activeSince = performance.now()
      } else if (activeSince !== null) {
        visibleDuration += performance.now() - activeSince
        activeSince = null
      }
    }
    syncVisibleDuration()
    document.addEventListener('visibilitychange', syncVisibleDuration)
    window.addEventListener('getaddshare:analytics-consent', syncVisibleDuration)
    window.addEventListener('pagehide', () => {
      syncVisibleDuration()
      if (durationSent || !hasAnalyticsConsent()) return
      durationSent = true
      const durationMs = visibleDuration + (activeSince === null ? 0 : performance.now() - activeSince)
      const durationSeconds = Math.min(1800, Math.floor(durationMs / 1000))
      if (durationSeconds >= 2) sendAnalytics({ event: 'page_duration', channel: 'site', duration_seconds: durationSeconds })
    }, { once: true })
  }
  initializeAnalytics()

  function pageContext(frame) {
    frame.contentWindow?.postMessage({
      type: 'addthis:page-context',
      title: document.querySelector('meta[property="og:title"]')?.getAttribute('content') || document.title,
      description: document.querySelector('meta[name="description"]')?.getAttribute('content') || document.querySelector('meta[property="og:description"]')?.getAttribute('content') || '',
      url: window.location.href,
    }, config.appOrigin)
  }

  function sendViewport(frame) {
    frame.contentWindow?.postMessage({ type: 'addthis:viewport', viewport: isMobile() ? 'mobile' : 'desktop' }, config.appOrigin)
  }

  function contactRequest(frame, message) {
    if (!message || !['captcha', 'submit'].includes(message.kind) || typeof message.id !== 'string') return
    const body = new FormData()
    body.append('action', 'getaddshare_contact')
    body.append('kind', message.kind)
    if (Array.isArray(message.entries)) {
      for (const entry of message.entries.slice(0, 100)) {
        if (!Array.isArray(entry) || typeof entry[0] !== 'string') continue
        const value = entry[1]
        if (typeof value === 'string') body.append(entry[0], value.slice(0, 20000))
        else if (value instanceof File && value.size <= 5 * 1024 * 1024) body.append(entry[0], value, value.name)
      }
    }

    fetch(config.ajaxUrl, { method: 'POST', credentials: 'same-origin', body })
      .then(async (response) => ({ response, result: await response.json() }))
      .then(({ response, result }) => {
        const json = result?.data && typeof result.data === 'object' ? result.data : null
        frame.contentWindow?.postMessage({
          type: 'addthis:contact-response',
          id: message.id,
          ok: response.ok && result?.success === true,
          status: response.status,
          json,
        }, config.appOrigin)
      })
      .catch(() => {
        frame.contentWindow?.postMessage({ type: 'addthis:contact-response', id: message.id, ok: false, status: 0, json: null }, config.appOrigin)
      })
  }

  function initializeFrames() {
    frames.forEach((frame) => {
    const url = new URL(frame.src)
    const mode = url.searchParams.get('mode')
    const requestedHeight = Number(url.searchParams.get('height'))
    const height = Number.isFinite(requestedHeight) && requestedHeight > 0 ? Math.min(requestedHeight, 2000) : 96
    const size = url.searchParams.get('size')
    const buttonHeight = size === 'small' ? 32 : size === 'large' ? 48 : 40
    const collapsedWidth = `${buttonHeight + 16}px`
    const expandedWidth = '224px'
    const showLabels = url.searchParams.get('labels') !== 'false'
    let dockExpanded = false
    let mobileDockExpanded = false
    let moreOpen = false
    let contactOpen = false

    const contactShowsBubble = () => {
      try {
        return JSON.parse(url.searchParams.get('contact') || '{}').bb !== 0
      } catch {
        return true
      }
    }

    const applyContact = () => {
      const position = url.searchParams.get(isMobile() ? 'mobile-position' : 'desktop-position')
      const closedWidth = contactShowsBubble() ? 'min(300px, calc(100vw - 24px))' : '72px'
      Object.assign(frame.style, {
        position: 'fixed', zIndex: '2147483000', display: 'block', border: '0', margin: '0', overflow: 'hidden',
        background: 'transparent', colorScheme: 'normal', transform: 'none', maxWidth: 'none', maxHeight: 'none',
        top: 'auto', right: 'auto', bottom: 'auto', left: 'auto', width: contactOpen ? '100%' : closedWidth,
        height: contactOpen ? '100%' : '72px',
      })
      if (contactOpen) {
        frame.style.top = '0'
        frame.style.left = '0'
      } else {
        frame.style.bottom = 'calc(12px + env(safe-area-inset-bottom, 0px))'
        frame.style[position === 'bottom-left' ? 'left' : 'right'] = '12px'
      }
      sendViewport(frame)
    }

    const applyDock = () => {
      const mobile = isMobile()
      const requested = url.searchParams.get(mobile ? 'mobile-position' : 'desktop-position')
      const position = mobile
        ? mobileDockExpanded && ['bottom-left', 'bottom-center', 'bottom-right'].includes(requested) ? requested : 'bottom-left'
        : ['left-center', 'right-center', 'bottom-left', 'bottom-center', 'bottom-right'].includes(requested) ? requested : 'right-center'
      const side = !mobile && ['left-center', 'right-center'].includes(position)
      if (!side) dockExpanded = false
      if (!mobile) mobileDockExpanded = false
      const mobileCount = mode === 'share'
        ? (url.searchParams.get('networks') || '').split(',').filter(Boolean).length
        : (() => { try { const profiles = JSON.parse(url.searchParams.get('profiles') || '[]'); return Array.isArray(profiles) ? profiles.length : 0 } catch { return 0 } })()
      const mobileWidth = Math.min(320, Math.max(0, window.innerWidth - 16))
      const expandedMobileWidth = Math.min(95 + Math.max(1, mobileCount) * 47, Math.max(0, window.innerWidth - 16))
      Object.assign(frame.style, {
        position: 'fixed', zIndex: '2147483000', display: 'block', boxSizing: 'border-box', border: '0',
        overflow: 'hidden', margin: '0', transition: 'width 180ms ease, height 180ms ease',
        width: mobile ? `${mobileDockExpanded ? expandedMobileWidth : mobileWidth}px` : side ? (dockExpanded ? expandedWidth : collapsedWidth) : 'min(560px, calc(100vw - 40px))',
        height: mobile ? '76px' : side ? `${height}px` : `${buttonHeight + 16}px`,
        maxWidth: mobile ? `${Math.max(0, window.innerWidth - 16)}px` : 'calc(100vw - 24px)',
        maxHeight: 'calc(100dvh - 24px)', top: 'auto', right: 'auto', bottom: 'auto', left: 'auto', transform: 'none',
      })
      frame.dataset.addthisSideDock = String(side)
      frame.dataset.addthisLabels = String(showLabels)
      frame.dataset.addthisMobile = String(mobile)
      frame.dataset.addthisCollapsedWidth = collapsedWidth
      frame.dataset.addthisExpandedWidth = expandedWidth
      if (position === 'left-center') {
        frame.style.left = '20px'; frame.style.top = '50%'; frame.style.transform = 'translateY(-50%)'
      } else if (position === 'right-center') {
        frame.style.right = '20px'; frame.style.top = '50%'; frame.style.transform = 'translateY(-50%)'
      } else {
        frame.style.bottom = mobile ? 'calc(8px + env(safe-area-inset-bottom, 0px))' : '20px'
        if (position === 'bottom-left') frame.style.left = mobile ? '8px' : '20px'
        else if (position === 'bottom-right') frame.style.right = mobile ? '8px' : '20px'
        else { frame.style.left = '50%'; frame.style.transform = 'translateX(-50%)' }
      }
      if (moreOpen) {
        frame.style.transition = 'none'; frame.style.top = '0'; frame.style.left = '0'; frame.style.right = 'auto'
        frame.style.bottom = 'auto'; frame.style.width = '100%'; frame.style.height = '100%'; frame.style.maxWidth = 'none'
        frame.style.maxHeight = 'none'; frame.style.transform = 'none'
      }
      sendViewport(frame)
    }

    const apply = mode === 'contact' ? applyContact : applyDock
    frame.addEventListener('load', () => { pageContext(frame); apply() })
    window.addEventListener('message', (event) => {
      if (event.source !== frame.contentWindow || event.origin !== config.appOrigin) return
      const message = event.data
      if (!message || typeof message !== 'object') return
      if (message.type === 'addthis:analytics-event') {
        const eventName = message.eventName
        const channel = message.channel
        if (['share', 'profile_click'].includes(eventName) && typeof channel === 'string' && channel.length <= 32) {
          sendAnalytics({ event: eventName, channel })
        }
        return
      }
      if (message.type === 'addthis:request-context') { pageContext(frame); return }
      if (message.type === 'addthis:request-viewport') { apply(); return }
      if (mode === 'contact') {
        if (message.type === 'addthis:contact-open') { contactOpen = message.open === true; applyContact() }
        if (message.type === 'addthis:contact-request') contactRequest(frame, message)
        return
      }
      if (message.type === 'addthis:more-open') {
        const opening = message.open === true
        const rect = opening && !moreOpen ? frame.getBoundingClientRect() : null
        moreOpen = opening
        applyDock()
        if (rect) frame.contentWindow?.postMessage({ type: 'addthis:more-frame', rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height } }, config.appOrigin)
      } else if (message.type === 'addthis:dock-expand') {
        if (message.mobile === true) {
          if (frame.dataset.addthisMobile === 'true') { mobileDockExpanded = message.expanded === true; applyDock() }
        } else if (frame.dataset.addthisSideDock === 'true' && frame.dataset.addthisLabels === 'true') {
          dockExpanded = message.expanded === true
          frame.style.width = dockExpanded ? expandedWidth : collapsedWidth
        }
      }
    })
    if (mode === 'contact') {
      mobileQuery.addEventListener('change', applyContact); coarseQuery.addEventListener('change', applyContact)
    } else {
      mobileQuery.addEventListener('change', applyDock); coarseQuery.addEventListener('change', applyDock)
      window.addEventListener('resize', applyDock)
    }
    pageContext(frame)
    apply()
  })

  window.addEventListener('resize', () => frames.forEach((frame) => {
    frame.contentWindow?.postMessage({ type: 'addthis:viewport', viewport: isMobile() ? 'mobile' : 'desktop' }, config.appOrigin)
  }))
  window.addEventListener('popstate', () => frames.forEach(pageContext))
  window.addEventListener('hashchange', () => frames.forEach(pageContext))
  }

  let initialized = false
  const initializeOnce = () => {
    if (initialized) return
    initialized = true
    initializeFrames()
  }
  const initializationTimeout = window.setTimeout(initializeOnce, 1200)
  const body = new URLSearchParams({ action: 'getaddshare_widget_config' })
  fetch(config.ajaxUrl, {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body,
  })
    .then(async (response) => ({ response, result: await response.json() }))
    .then(({ response, result }) => {
      const latest = response.ok && result?.success === true && result.data && typeof result.data === 'object'
        ? result.data
        : null
      if (latest) {
        frames.forEach((frame) => {
          const mode = frame.dataset.mode
          const src = typeof latest[mode] === 'string' ? latest[mode] : ''
          if (src && frame.src !== src) frame.src = src
        })
      }
    })
    .catch(() => {})
    .finally(() => {
      window.clearTimeout(initializationTimeout)
      initializeOnce()
    })
})()
