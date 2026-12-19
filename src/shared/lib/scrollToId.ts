/** Smooth-scroll to an element id. We avoid `#hash` links because the app uses HashRouter. */
export function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
