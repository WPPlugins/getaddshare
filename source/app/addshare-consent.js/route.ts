export const dynamic = 'force-static'

export function GET() {
  const script = `(() => {
  const loader = document.currentScript;
  const config = window.GetaddshareConsentConfig || null;
  if (!loader || (config ? config.enabled !== true : loader.getAttribute('data-analytics-enabled') !== 'true')) return;
  if (window.__getaddshareConsentManager) return;
  if (typeof window.getaddshareAnalyticsConsent === 'function') return;

  const translations = {
    de: {
      label: 'Einwilligung für Analytics',
      message: 'Analytics startet erst nach deiner Zustimmung. Deine Auswahl bleibt auf dieser Website gespeichert.',
      accept: 'Analytics erlauben',
      reject: 'Nur notwendige',
    },
    en: {
      label: 'Analytics consent',
      message: 'Analytics starts only with your consent. Your choice stays saved on this site.',
      accept: 'Allow analytics',
      reject: 'Necessary only',
    },
    fr: {
      label: 'Consentement Analytics',
      message: 'Les statistiques démarrent uniquement après votre accord. Votre choix reste enregistré sur ce site.',
      accept: 'Autoriser les statistiques',
      reject: 'Nécessaires uniquement',
    },
    es: {
      label: 'Consentimiento de analítica',
      message: 'Las analíticas solo comienzan tras tu consentimiento. Tu elección queda guardada en este sitio.',
      accept: 'Permitir analítica',
      reject: 'Solo necesarias',
    },
    it: {
      label: 'Consenso Analytics',
      message: 'Analytics parte solo dopo il tuo consenso. La scelta resta salvata su questo sito.',
      accept: 'Consenti Analytics',
      reject: 'Solo necessari',
    },
    tr: {
      label: 'Analiz izni',
      message: 'Analiz yalnızca izninle başlar. Tercihin bu sitede kayıtlı kalır.',
      accept: 'Analize izin ver',
      reject: 'Yalnızca gerekli',
    },
    ru: {
      label: 'Согласие на аналитику',
      message: 'Аналитика начинается только с вашего согласия. Ваш выбор сохранится на этом сайте.',
      accept: 'Разрешить аналитику',
      reject: 'Только необходимые',
    },
    zh: {
      label: '分析统计授权',
      message: '仅在你同意后才会开始统计。你的选择会保存在本网站。',
      accept: '允许统计',
      reject: '仅必要项',
    },
    ja: {
      label: '分析への同意',
      message: '同意後にのみ分析を開始します。選択内容はこのサイトに保存されます。',
      accept: '分析を許可',
      reject: '必要なもののみ',
    },
    ar: {
      label: 'الموافقة على التحليلات',
      message: 'تبدأ التحليلات بعد موافقتك فقط. يُحفظ اختيارك على هذا الموقع.',
      accept: 'السماح بالتحليلات',
      reject: 'الضرورية فقط',
    },
  };
  const requestedLanguage = ((config && config.lang) || loader.getAttribute('data-lang') || document.documentElement.lang || 'de')
    .toLowerCase()
    .split('-')[0];
  const copy = translations[requestedLanguage] || translations.de;
  const cookieName = 'getaddshare_analytics_consent';
  const cookieMaxAge = 60 * 60 * 24 * 180;
  let memoryChoice = null;
  let banner = null;
  let bannerPositionFrame = 0;
  let widgetMutationObserver = null;
  let widgetResizeObserver = null;
  let observedWidgetRoot = null;
  let observedWidgetAnchor = null;

  const readChoice = () => {
    if (memoryChoice) return memoryChoice;
    const prefix = cookieName + '=';
    const entry = document.cookie.split(';').map((part) => part.trim()).find((part) => part.indexOf(prefix) === 0);
    const value = entry ? entry.slice(prefix.length) : '';
    return value === 'accepted' || value === 'denied' ? value : null;
  };

  const hasConsent = () => readChoice() === 'accepted';
  window.getaddshareAnalyticsConsent = hasConsent;

  const closeBanner = () => {
    if (bannerPositionFrame) window.cancelAnimationFrame(bannerPositionFrame);
    bannerPositionFrame = 0;
    window.removeEventListener('resize', scheduleBannerPosition);
    window.removeEventListener('scroll', scheduleBannerPosition);
    if (widgetMutationObserver) widgetMutationObserver.disconnect();
    if (widgetResizeObserver) widgetResizeObserver.disconnect();
    if (observedWidgetRoot) observedWidgetRoot.removeEventListener('load', scheduleBannerPosition, true);
    widgetMutationObserver = null;
    widgetResizeObserver = null;
    observedWidgetRoot = null;
    observedWidgetAnchor = null;
    if (banner) banner.remove();
    banner = null;
  };

  const saveChoice = (choice) => {
    memoryChoice = choice;
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    try {
      document.cookie = cookieName + '=' + choice + '; Max-Age=' + cookieMaxAge + '; Path=/; SameSite=Lax' + secure;
    } catch (error) {}
    closeBanner();
    window.dispatchEvent(new Event('getaddshare:analytics-consent'));
  };

  const findWidgetRoot = () => {
    let sibling = loader.nextElementSibling;
    if (sibling === banner) sibling = sibling.nextElementSibling;
    return sibling?.matches('iframe, [data-addshare-widget], [data-addthis-widget], addshare-widget, addthis-widget') ? sibling : (config ? document.querySelector('iframe[data-getaddshare-widget="1"]') : null);
  };

  const findWidgetAnchor = () => {
    const root = findWidgetRoot();
    if (root?.matches('iframe')) return root;
    return root?.matches('[data-addshare-widget], [data-addthis-widget]') ? root.querySelector('iframe') || root : root;
  };

  const positionBanner = () => {
    if (!banner) return;
    const anchor = findWidgetAnchor();
    if (!anchor) return;

    const rect = anchor.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    const margin = 12;
    const gap = 8;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const bannerRect = banner.getBoundingClientRect();
    const bannerWidth = Math.min(bannerRect.width || 360, viewportWidth - margin * 2);
    const bannerHeight = Math.min(bannerRect.height || 160, viewportHeight - margin * 2);
    const maxLeft = Math.max(margin, viewportWidth - bannerWidth - margin);

    banner.style.left = 'auto';
    banner.style.right = 'auto';
    if (rect.left >= viewportWidth * 0.55) {
      const right = Math.max(margin, Math.min(maxLeft, viewportWidth - rect.right));
      banner.style.right = right + 'px';
    } else if (rect.right <= viewportWidth * 0.45) {
      const left = Math.max(margin, Math.min(maxLeft, rect.left));
      banner.style.left = left + 'px';
    } else {
      const centeredLeft = (rect.left + rect.right - bannerWidth) / 2;
      banner.style.left = Math.max(margin, Math.min(maxLeft, centeredLeft)) + 'px';
    }

    if (rect.top >= bannerHeight + gap + margin) {
      banner.style.top = 'auto';
      banner.style.bottom = Math.max(margin, viewportHeight - rect.top + gap) + 'px';
    } else if (viewportHeight - rect.bottom >= bannerHeight + gap + margin) {
      banner.style.top = rect.bottom + gap + 'px';
      banner.style.bottom = 'auto';
    } else {
      const maxTop = Math.max(margin, viewportHeight - bannerHeight - margin);
      const preferredTop = rect.top - bannerHeight - gap;
      banner.style.top = Math.max(margin, Math.min(maxTop, preferredTop)) + 'px';
      banner.style.bottom = 'auto';
    }
  };

  const scheduleBannerPosition = () => {
    if (!banner || bannerPositionFrame) return;
    bannerPositionFrame = window.requestAnimationFrame(() => {
      bannerPositionFrame = 0;
      positionBanner();
    });
  };

  const observeWidgetAnchor = () => {
    if (!widgetResizeObserver) return;
    const anchor = findWidgetAnchor();
    if (!anchor || anchor === observedWidgetAnchor) return;
    if (observedWidgetAnchor) widgetResizeObserver.unobserve(observedWidgetAnchor);
    observedWidgetAnchor = anchor;
    widgetResizeObserver.observe(anchor);
  };

  const observeWidget = () => {
    const root = findWidgetRoot();
    if (!root) {
      const parent = loader.parentNode;
      if (parent && !widgetMutationObserver) {
        widgetMutationObserver = new MutationObserver(() => {
          if (!findWidgetRoot()) return;
          widgetMutationObserver.disconnect();
          widgetMutationObserver = null;
          observeWidget();
          scheduleBannerPosition();
        });
        widgetMutationObserver.observe(parent, { childList: true });
      }
      return;
    }

    observedWidgetRoot = root;
    widgetMutationObserver = new MutationObserver(() => {
      observeWidgetAnchor();
      scheduleBannerPosition();
    });
    widgetMutationObserver.observe(root, { childList: true, subtree: true });
    root.addEventListener('load', scheduleBannerPosition, true);
    if (typeof ResizeObserver !== 'undefined') {
      widgetResizeObserver = new ResizeObserver(scheduleBannerPosition);
      observeWidgetAnchor();
    }
  };

  const showBanner = (force) => {
    if (banner || (!force && readChoice() !== null)) return;

    const render = () => {
      if (banner || (!force && readChoice() !== null) || !document.body) return;

      banner = document.createElement('section');
      banner.setAttribute('role', 'region');
      banner.setAttribute('aria-label', copy.label);
      banner.dir = requestedLanguage === 'ar' ? 'rtl' : 'ltr';
      banner.style.cssText = 'box-sizing:border-box;position:fixed;z-index:2147483001;width:min(360px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;margin:0;padding:12px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;color:#172033;box-shadow:0 4px 16px rgba(15,23,42,.12);font:14px/1.45 system-ui,sans-serif;display:grid;gap:8px;right:12px;bottom:12px';

      const message = document.createElement('p');
      message.textContent = copy.message;
      message.style.cssText = 'margin:0';

      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px';

      const rejectButton = document.createElement('button');
      rejectButton.type = 'button';
      rejectButton.textContent = copy.reject;
      rejectButton.style.cssText = 'min-height:44px;padding:8px 10px;border:1px solid #94a3b8;border-radius:8px;background:#fff;color:#172033;font:inherit;font-weight:600;cursor:pointer';
      rejectButton.addEventListener('click', () => saveChoice('denied'));

      const acceptButton = document.createElement('button');
      acceptButton.type = 'button';
      acceptButton.textContent = copy.accept;
      acceptButton.style.cssText = 'min-height:44px;padding:8px 10px;border:1px solid #087c9d;border-radius:8px;background:#087c9d;color:#fff;font:inherit;font-weight:600;cursor:pointer';
      acceptButton.addEventListener('click', () => saveChoice('accepted'));

      actions.append(rejectButton, acceptButton);
      banner.append(message, actions);
      document.body.append(banner);
      observeWidget();
      window.addEventListener('resize', scheduleBannerPosition);
      window.addEventListener('scroll', scheduleBannerPosition, { passive: true });
      scheduleBannerPosition();
    };

    if (document.body) render();
    else document.addEventListener('DOMContentLoaded', render, { once: true });
  };

  window.getaddshareOpenConsentSettings = () => showBanner(true);
  window.__getaddshareConsentManager = { showSettings: window.getaddshareOpenConsentSettings };
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const trigger = event.target.closest('[data-getaddshare-consent-settings]');
    if (!trigger) return;
    if (trigger instanceof HTMLAnchorElement) event.preventDefault();
    showBanner(true);
  });
  if (config ? config.settingsOnly !== true : loader.getAttribute('data-settings-only') !== 'true') showBanner(false);
})();`

  return new Response(script, {
    headers: {
      'Cache-Control': 'public, max-age=300',
      'Content-Type': 'application/javascript; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
