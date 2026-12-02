// @vitest-environment node
import { describe, it, expect } from 'vitest';
import * as runtime from '../src/runtime';
import { UA, browserGlobals, simulate } from './helpers/globals';

const nodeProcess = { versions: { node: '20.11.0' }, platform: 'linux', env: {} };

class WorkerScope {}
class DedicatedScope extends WorkerScope {}
class SharedScope extends WorkerScope {}
class ServiceScope extends WorkerScope {}

function workerGlobals(Scope: new () => object) {
  const self = new Scope();
  return {
    self,
    importScripts: () => undefined,
    navigator: { userAgent: UA.chromeWindows, onLine: true },
    location: { protocol: 'https:', hostname: 'example.com' },
    DedicatedWorkerGlobalScope: DedicatedScope,
    SharedWorkerGlobalScope: SharedScope,
    ServiceWorkerGlobalScope: ServiceScope,
  };
}

describe('Runtime Detection (simulated globals)', () => {
  describe('isBrowser', () => {
    it('is true for a browser document context', () => {
      simulate(browserGlobals({ userAgent: UA.chromeWindows }), () => {
        expect(runtime.isBrowser()).toBe(true);
      });
    });

    it('is false without window', () => {
      simulate({}, () => expect(runtime.isBrowser()).toBe(false));
    });

    it('is false when window has no document (Deno 1.x, React Native)', () => {
      simulate({ window: {} }, () => expect(runtime.isBrowser()).toBe(false));
    });

    it('is false under jsdom', () => {
      simulate(
        { window: { document: {}, navigator: { userAgent: 'Mozilla/5.0 jsdom/23.0.0' } } },
        () => {
          expect(runtime.isBrowser()).toBe(false);
          expect(runtime.isJsDom()).toBe(true);
        }
      );
    });
  });

  describe('server runtimes', () => {
    it('detects Node.js', () => {
      simulate({ process: nodeProcess }, () => {
        expect(runtime.isNode()).toBe(true);
        expect(runtime.getRuntimeEnvironment()).toBe('node');
      });
    });

    it('is not Node.js without process, without versions, or with a bundler process shim', () => {
      simulate({}, () => expect(runtime.isNode()).toBe(false));
      simulate({ process: {} }, () => expect(runtime.isNode()).toBe(false));
      simulate({ process: { versions: undefined } }, () => expect(runtime.isNode()).toBe(false));
      simulate({ process: { browser: true, env: {}, platform: 'browser', versions: {} } }, () => {
        expect(runtime.isNode()).toBe(false);
      });
    });

    it('detects Bun (which also sets process.versions.node)', () => {
      simulate(
        { process: { versions: { node: '22.0.0', bun: '1.1.0' } }, Bun: { version: '1.1.0' } },
        () => {
          expect(runtime.isBun()).toBe(true);
          expect(runtime.isNode()).toBe(false);
          expect(runtime.getRuntimeEnvironment()).toBe('bun');
        }
      );
      simulate({ Bun: {} }, () => expect(runtime.isBun()).toBe(false));
    });

    it('detects Deno (Deno 2 also exposes process)', () => {
      simulate(
        { process: nodeProcess, Deno: { version: { deno: '2.0.0' }, build: { os: 'linux' } } },
        () => {
          expect(runtime.isDeno()).toBe(true);
          expect(runtime.isNode()).toBe(false);
          expect(runtime.getRuntimeEnvironment()).toBe('deno');
        }
      );
      simulate({ Deno: {} }, () => expect(runtime.isDeno()).toBe(false));
    });

    it('detects edge runtimes before Node.js compatibility layers', () => {
      simulate({ EdgeRuntime: 'edge-runtime', process: nodeProcess }, () => {
        expect(runtime.isEdgeRuntime()).toBe(true);
        expect(runtime.getRuntimeEnvironment()).toBe('edge-runtime');
      });
      simulate({ self: {}, navigator: { userAgent: 'Cloudflare-Workers' } }, () => {
        expect(runtime.isEdgeRuntime()).toBe(true);
        expect(runtime.getRuntimeEnvironment()).toBe('edge-runtime');
      });
      simulate({ Netlify: { env: {} }, Deno: { version: { deno: '1.40.0' } } }, () => {
        expect(runtime.getRuntimeEnvironment()).toBe('edge-runtime');
      });
      simulate({ process: nodeProcess }, () => expect(runtime.isEdgeRuntime()).toBe(false));
    });

    it('returns unknown when nothing is recognised', () => {
      simulate({}, () => expect(runtime.getRuntimeEnvironment()).toBe('unknown'));
    });
  });

  describe('Electron', () => {
    it('detects the main process via process.versions.electron', () => {
      simulate(
        { process: { versions: { node: '20.9.0', electron: '28.0.0' }, platform: 'win32' } },
        () => {
          expect(runtime.isElectron()).toBe(true);
          expect(runtime.getRuntimeEnvironment()).toBe('electron');
        }
      );
    });

    it('detects a context-isolated renderer (no process) loaded from file://', () => {
      simulate(
        browserGlobals({
          userAgent: UA.electron,
          vendor: 'Google Inc.',
          documentURI: 'file:///C:/app/index.html',
        }),
        () => {
          expect(runtime.isElectron()).toBe(true);
          expect(runtime.isCordova()).toBe(false);
          expect(runtime.getRuntimeEnvironment()).toBe('electron');
        }
      );
    });

    it('is false for plain Node.js', () => {
      simulate({ process: nodeProcess }, () => expect(runtime.isElectron()).toBe(false));
    });
  });

  describe('hybrid and mobile shells', () => {
    it('detects React Native via navigator.product', () => {
      simulate({ window: {}, navigator: { product: 'ReactNative' } }, () => {
        expect(runtime.isReactNative()).toBe(true);
        expect(runtime.getRuntimeEnvironment()).toBe('react-native');
      });
    });

    it('detects a React Native WebView', () => {
      simulate(
        browserGlobals({ userAgent: UA.safariIphone, window: { ReactNativeWebView: {} } }),
        () => {
          expect(runtime.isReactNative()).toBe(true);
        }
      );
    });

    it('detects Cordova only from the cordova global', () => {
      simulate(
        browserGlobals({ userAgent: UA.chromeAndroidPhone, window: { cordova: {} } }),
        () => {
          expect(runtime.isCordova()).toBe(true);
          expect(runtime.getRuntimeEnvironment()).toBe('cordova');
        }
      );
      simulate(
        browserGlobals({ userAgent: UA.chromeAndroidPhone, window: { PhoneGap: {} } }),
        () => {
          expect(runtime.isCordova()).toBe(true);
        }
      );
    });

    it('does not report a local file:// page or about:blank as Cordova', () => {
      for (const documentURI of [
        'file:///C:/site/index.html',
        'about:blank',
        'chrome-extension://abc/popup.html',
      ]) {
        simulate(
          browserGlobals({ userAgent: UA.chromeWindows, vendor: 'Google Inc.', documentURI }),
          () => {
            expect(runtime.isCordova()).toBe(false);
            expect(runtime.getRuntimeEnvironment()).toBe('browser');
          }
        );
      }
    });

    it('detects Capacitor and Tauri (v1 and v2 globals)', () => {
      simulate(browserGlobals({ userAgent: UA.safariIphone, window: { Capacitor: {} } }), () => {
        expect(runtime.isCapacitor()).toBe(true);
        expect(runtime.getRuntimeEnvironment()).toBe('capacitor');
      });
      simulate(browserGlobals({ userAgent: UA.safariMac, window: { __TAURI__: {} } }), () => {
        expect(runtime.getRuntimeEnvironment()).toBe('tauri');
      });
      simulate(
        browserGlobals({ userAgent: UA.safariMac, window: { __TAURI_INTERNALS__: {} } }),
        () => {
          expect(runtime.isTauri()).toBe(true);
        }
      );
    });
  });

  describe('workers', () => {
    it('detects dedicated, shared and service workers', () => {
      simulate(workerGlobals(DedicatedScope), () => {
        expect(runtime.isWebWorker()).toBe(true);
        expect(runtime.isDedicatedWorker()).toBe(true);
        expect(runtime.isSharedWorker()).toBe(false);
        expect(runtime.getRuntimeEnvironment()).toBe('dedicated-worker');
      });
      simulate(workerGlobals(SharedScope), () => {
        expect(runtime.isSharedWorker()).toBe(true);
        expect(runtime.getRuntimeEnvironment()).toBe('shared-worker');
      });
      simulate(workerGlobals(ServiceScope), () => {
        expect(runtime.isServiceWorker()).toBe(true);
        expect(runtime.getRuntimeEnvironment()).toBe('service-worker');
      });
    });

    it('falls back to web-worker when the scope constructors are unavailable', () => {
      simulate({ self: {}, importScripts: () => undefined }, () => {
        expect(runtime.isWebWorker()).toBe(true);
        expect(runtime.isDedicatedWorker()).toBe(false);
        expect(runtime.isServiceWorker()).toBe(false);
        expect(runtime.getRuntimeEnvironment()).toBe('web-worker');
      });
    });

    it('is not a worker without importScripts, or under jsdom', () => {
      simulate({ self: {} }, () => expect(runtime.isWebWorker()).toBe(false));
      simulate(
        { self: {}, importScripts: () => undefined, navigator: { userAgent: 'jsdom' } },
        () => {
          expect(runtime.isWebWorker()).toBe(false);
        }
      );
    });
  });
});
