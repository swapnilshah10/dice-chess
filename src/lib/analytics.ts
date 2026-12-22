// Google Analytics 4, same property as Atom Reaction and Ultimate Tic Tac Toe. Page views and game counts only, no personal data.
const ID = 'G-MX2XW6ZNDN';

type Params = Record<string, string | number>;
declare global { interface Window { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void } }

const allowed = () =>
    typeof window !== 'undefined' && !['localhost', '127.0.0.1'].includes(window.location.hostname) && navigator.doNotTrack !== '1';

let started = false;

/** Loads gtag.js after the first interaction (or 8 s), so it never competes with first paint. Events sent earlier are queued. */
export function initAnalytics() {
    if (started || !allowed()) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    // gtag.js needs the real `arguments` object, not an array.
    // eslint-disable-next-line prefer-rest-params
    window.gtag = function () { (window.dataLayer as unknown[]).push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    const load = () => {
        if (document.getElementById('ga4')) return;
        ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(e => window.removeEventListener(e, load));
        const s = document.createElement('script');
        s.id = 'ga4'; s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
        document.head.appendChild(s);
    };
    ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(e => window.addEventListener(e, load, { once: true, passive: true }));
    setTimeout(load, 8000);
}

export function track(name: string, params: Params = {}) {
    if (started && window.gtag) window.gtag('event', name, params);
}
