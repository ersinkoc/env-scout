import {
  asObject,
  getDocument,
  getGlobal,
  getNavigator,
  getPlatform,
  getUserAgent,
  getWindow,
  matchesMedia,
  readNumber,
  readString,
  safely
} from '../internal/globals';

interface ScreenSize {
  width: number;
  height: number;
}

const MOBILE_UA = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i;

function maxTouchPoints(): number {
  const nav = getNavigator();
  return readNumber(nav, 'maxTouchPoints') ?? readNumber(nav, 'msMaxTouchPoints') ?? 0;
}

/** Tablet user agents: iPad, Android without the "Mobile" token, and iPadOS 13+ (desktop UA + touch). */
function isTabletUserAgent(): boolean {
  const ua = getUserAgent();
  return (
    /iPad/i.test(ua) ||
    (/Android/i.test(ua) && !/Mobile/i.test(ua)) ||
    (getPlatform() === 'MacIntel' && maxTouchPoints() > 1)
  );
}

function isMobileUserAgent(): boolean {
  const ua = getUserAgent();
  // Android tablets omit "Mobile"; they are tablets, not phones.
  if (/Android/i.test(ua) && !/Mobile/i.test(ua)) return false;
  return MOBILE_UA.test(ua);
}

function viewportWidth(): number {
  return readNumber(getWindow(), 'innerWidth') ?? 0;
}

export function isMobile(): boolean {
  if (getWindow() === undefined) return false;
  if (isTabletUserAgent()) return false;
  const width = viewportWidth();
  return isMobileUserAgent() || (width > 0 && width <= 768 && isTouchDevice());
}

export function isTablet(): boolean {
  if (getWindow() === undefined) return false;
  if (isTabletUserAgent()) return true;
  const width = viewportWidth();
  return !isMobileUserAgent() && width > 768 && width <= 1024 && isTouchDevice();
}

export function isDesktop(): boolean {
  return !isMobile() && !isTablet();
}

export function isTouchDevice(): boolean {
  const win = getWindow();
  if (win === undefined) return false;
  return (
    safely(() => 'ontouchstart' in win, false) ||
    maxTouchPoints() > 0 ||
    matchesMedia('(pointer: coarse)')
  );
}

export function isRetina(): boolean {
  const win = getWindow();
  if (win === undefined) return false;
  return (
    (readNumber(win, 'devicePixelRatio') ?? 1) > 1 ||
    matchesMedia('(-webkit-min-device-pixel-ratio: 1.5), (min-resolution: 144dpi)')
  );
}

export function getDeviceType(): string {
  if (isMobile()) return 'mobile';
  if (isTablet()) return 'tablet';
  return 'desktop';
}

export function getScreenSize(): ScreenSize | null {
  const win = getWindow();
  if (win === undefined) return null;

  const doc = getDocument();
  const fromDocument = (key: 'clientWidth' | 'clientHeight'): number =>
    safely(
      () => readNumber(asObject(doc?.documentElement), key) || readNumber(asObject(doc?.body), key) || 0,
      0
    );

  return {
    width: readNumber(win, 'innerWidth') || fromDocument('clientWidth'),
    height: readNumber(win, 'innerHeight') || fromDocument('clientHeight')
  };
}

export function getOrientation(): 'portrait' | 'landscape' | null {
  if (getWindow() === undefined) return null;

  const type = safely(() => readString(asObject(asObject(getGlobal('screen'))?.orientation), 'type'), '').toLowerCase();
  if (type.includes('portrait')) return 'portrait';
  if (type.includes('landscape')) return 'landscape';

  const size = getScreenSize();
  if (size) {
    return size.width > size.height ? 'landscape' : 'portrait';
  }

  return null;
}

export function isSmallScreen(): boolean {
  const size = getScreenSize();
  return size ? size.width < 576 : false;
}

export function isMediumScreen(): boolean {
  const size = getScreenSize();
  return size ? size.width >= 576 && size.width < 1200 : false;
}

export function isLargeScreen(): boolean {
  const size = getScreenSize();
  return size ? size.width >= 1200 : false;
}

export function isDarkMode(): boolean {
  return matchesMedia('(prefers-color-scheme: dark)');
}

export function isLightMode(): boolean {
  return matchesMedia('(prefers-color-scheme: light)');
}

export function prefersReducedMotion(): boolean {
  return matchesMedia('(prefers-reduced-motion: reduce)');
}

export function getColorScheme(): 'dark' | 'light' | 'no-preference' {
  if (isDarkMode()) return 'dark';
  if (isLightMode()) return 'light';
  return 'no-preference';
}

export function getSystemLanguage(): string | null {
  const nav = getNavigator();
  if (nav === undefined) return null;
  const language = readString(nav, 'language');
  if (language !== '') return language;
  const first = safely(() => asObject(nav.languages)?.[0], undefined);
  return typeof first === 'string' && first !== '' ? first : null;
}

export function getTimezone(): string | null {
  return safely(() => {
    if (typeof Intl === 'undefined') return null;
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  }, null);
}
