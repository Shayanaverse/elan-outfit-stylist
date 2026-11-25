/** Only app-owned cache files may be deleted; never a library original or wardrobe file. */
export function isTemporarySelfieFile(uri: string, cacheUri: string): boolean {
  try {
    const file = new URL(uri);
    const cache = new URL(cacheUri);
    const prefix = cache.pathname.replace(/\/?$/, '/');
    return file.protocol === 'file:' && cache.protocol === 'file:' &&
      file.host === cache.host && file.pathname.startsWith(prefix) &&
      !/%2f|%5c|%2e/i.test(file.pathname);
  } catch {
    return false;
  }
}
