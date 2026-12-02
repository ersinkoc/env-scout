import {
  asObject,
  getNavigator,
  type Loose,
  readNumber,
  readString,
  safely,
} from '../internal/globals';

interface ConnectionInfo {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

/** Network Information API object (`navigator.connection` or vendor-prefixed). */
function getConnection(): Loose {
  return safely(() => {
    const nav = getNavigator();
    if (nav === undefined) return undefined;
    return (
      asObject(nav.connection) ?? asObject(nav.mozConnection) ?? asObject(nav.webkitConnection)
    );
  }, undefined);
}

/** `navigator.onLine`; `true` when the runtime cannot tell (Node, Deno, workers without the API). */
export function isOnline(): boolean {
  return safely(() => getNavigator()?.onLine !== false, true);
}

export function isOffline(): boolean {
  return !isOnline();
}

export function getConnectionType(): string | null {
  const connection = getConnection();
  if (connection === undefined) return null;
  return readString(connection, 'type') || readString(connection, 'effectiveType') || null;
}

export function isSlowConnection(): boolean {
  const connection = getConnection();
  if (connection === undefined) return false;

  const effectiveType = readString(connection, 'effectiveType').toLowerCase();
  if (effectiveType === 'slow-2g' || effectiveType === '2g') return true;

  const downlink = readNumber(connection, 'downlink');
  if (downlink !== undefined && downlink > 0 && downlink < 1) return true;

  const rtt = readNumber(connection, 'rtt');
  return rtt !== undefined && rtt > 500;
}

export function getConnectionInfo(): ConnectionInfo | null {
  const connection = getConnection();
  if (connection === undefined) return null;

  return safely<ConnectionInfo | null>(
    () => ({
      effectiveType: connection.effectiveType,
      downlink: connection.downlink,
      rtt: connection.rtt,
      saveData: connection.saveData,
    }),
    null
  );
}
