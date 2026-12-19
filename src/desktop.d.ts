// Set by desktop/preload.ts in the Electron app only; undefined in the browser.
interface Window {
  desktop?: { isDesktop: true; platform: string };
}
