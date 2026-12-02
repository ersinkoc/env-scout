import { describe, it, expect } from 'vitest';
import * as device from '../src/device';
import { browserGlobals, simulate, UA, type Stubs } from './helpers/globals';

/**
 * Phone / tablet / desktop classification. The user agent decides when it names a
 * phone or tablet; otherwise touch-first devices (primary pointer coarse) are classified
 * by the shorter viewport side: < 600 phone, 600-1024 tablet, wider desktop.
 */

const DESKTOP_LINUX =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
// Galaxy Z Fold5: Chrome sends "Mobile" on the cover screen and drops it when unfolded.
const FOLD_FOLDED =
  'Mozilla/5.0 (Linux; Android 14; SM-F946B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
const FOLD_UNFOLDED =
  'Mozilla/5.0 (Linux; Android 14; SM-F946B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

interface Device {
  ua: string;
  width: number;
  height: number;
  touchPoints?: number;
  coarse?: boolean;
}

function stubs({ ua, width, height, touchPoints = 5, coarse = touchPoints > 0 }: Device): Stubs {
  return browserGlobals({
    userAgent: ua,
    vendor: 'Google Inc.',
    maxTouchPoints: touchPoints,
    innerWidth: width,
    innerHeight: height,
    media: { '(pointer: coarse)': coarse },
  });
}

function classify(target: Device): string {
  return simulate(stubs(target), () => {
    const type = device.getDeviceType();
    // The three predicates always agree with getDeviceType().
    expect([device.isMobile(), device.isTablet(), device.isDesktop()]).toEqual([
      type === 'mobile',
      type === 'tablet',
      type === 'desktop',
    ]);
    return type;
  });
}

describe('device breakpoints', () => {
  it.each([
    ['Android phone, portrait', 'mobile', { ua: UA.chromeAndroidPhone, width: 412, height: 915 }],
    ['Android phone, landscape', 'mobile', { ua: UA.chromeAndroidPhone, width: 915, height: 412 }],
    ['iPhone, landscape', 'mobile', { ua: UA.safariIphone, width: 932, height: 430 }],
    ['foldable folded (cover screen)', 'mobile', { ua: FOLD_FOLDED, width: 344, height: 882 }],
    ['foldable unfolded, portrait', 'tablet', { ua: FOLD_UNFOLDED, width: 884, height: 1104 }],
    ['foldable unfolded, landscape', 'tablet', { ua: FOLD_UNFOLDED, width: 1104, height: 884 }],
    [
      'Android tablet, landscape wider than 1024',
      'tablet',
      { ua: UA.chromeAndroidTablet, width: 1280, height: 800 },
    ],
    ['iPad, landscape', 'tablet', { ua: UA.safariIpad, width: 1180, height: 820 }],
  ] as const)('%s → %s (user agent)', (_name, expected, target) => {
    expect(classify(target)).toBe(expected);
  });

  it.each([
    ['phone, portrait', 'mobile', { width: 412, height: 915 }],
    ['phone, landscape', 'mobile', { width: 915, height: 412 }],
    ['foldable unfolded, landscape (Pixel Fold)', 'tablet', { width: 841, height: 701 }],
    ['tablet, portrait', 'tablet', { width: 800, height: 1280 }],
    ['tablet, landscape wider than 1024', 'tablet', { width: 1280, height: 800 }],
    ['12.9" tablet, landscape', 'tablet', { width: 1366, height: 1024 }],
    ['large touch display', 'desktop', { width: 1920, height: 1080 }],
  ] as const)('desktop-mode %s → %s (shorter viewport side)', (_name, expected, size) => {
    expect(classify({ ua: DESKTOP_LINUX, ...size })).toBe(expected);
  });

  it.each([
    [599, 'mobile'],
    [600, 'tablet'],
    [1024, 'tablet'],
    [1025, 'desktop'],
  ] as const)('shorter side %d → %s', (side, expected) => {
    expect(classify({ ua: DESKTOP_LINUX, width: side, height: 1400 })).toBe(expected);
    expect(classify({ ua: DESKTOP_LINUX, width: 1400, height: side })).toBe(expected);
  });

  it.each([
    [375, 800],
    [700, 900],
    [1000, 700],
    [1920, 1080],
  ])('a touchscreen laptop (fine primary pointer) stays a desktop at %dx%d', (width, height) => {
    expect(classify({ ua: UA.chromeWindows, width, height, touchPoints: 10, coarse: false })).toBe(
      'desktop'
    );
  });

  it('a narrow window without touch is a desktop', () => {
    expect(classify({ ua: UA.chromeWindows, width: 375, height: 700, touchPoints: 0 })).toBe(
      'desktop'
    );
  });

  it('falls back to touch support when matchMedia is missing', () => {
    const withoutMatchMedia = (target: Device): string => {
      const globals = stubs(target);
      delete (globals.window as Record<string, unknown>).matchMedia;
      return simulate(globals, () => device.getDeviceType());
    };
    expect(withoutMatchMedia({ ua: DESKTOP_LINUX, width: 915, height: 412 })).toBe('mobile');
    expect(withoutMatchMedia({ ua: DESKTOP_LINUX, width: 915, height: 412, touchPoints: 0 })).toBe(
      'desktop'
    );
  });

  it('uses the width alone when the height is unknown, and nothing without a size', () => {
    const sized = (innerWidth: number | undefined, innerHeight: number | undefined): string =>
      simulate(
        browserGlobals({
          userAgent: DESKTOP_LINUX,
          maxTouchPoints: 5,
          media: { '(pointer: coarse)': true },
          window: { innerWidth, innerHeight },
        }),
        () => device.getDeviceType()
      );
    expect(sized(412, 0)).toBe('mobile');
    expect(sized(undefined, 800)).toBe('tablet');
    expect(sized(0, 0)).toBe('desktop');
  });
});
