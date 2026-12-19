import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './index.css';
import './app/desktop.css';

// In the Electron app, scope the title-bar styles in app/desktop.css to it; the web version is untouched.
if (window.desktop?.isDesktop) document.documentElement.classList.add('is-desktop');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
