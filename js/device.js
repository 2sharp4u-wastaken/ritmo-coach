// Which device the parent is holding, for steps that differ (iPadOS reports itself as a Mac with a touch screen).
export function device(ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '', touch = (typeof navigator !== 'undefined' && navigator.maxTouchPoints) || 0) {
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return 'desktop';
}
