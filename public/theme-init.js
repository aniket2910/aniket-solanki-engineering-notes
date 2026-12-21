// Applies the saved theme before first paint, so there is no flash. A file rather than an inline
// script, so the Content-Security-Policy can allow scripts from this origin only (server/static.ts).
try {
  var t = localStorage.getItem('en:theme');
  document.documentElement.dataset.theme = t || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
} catch (e) {}
