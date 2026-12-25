import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

try {
  registerSW({ immediate: true });
} catch {
  // Ignore service worker registration errors in restricted sandboxes/iframes
}

const rootEl = document.getElementById('root');
if (rootEl) {
  try {
    sessionStorage.removeItem('doro_auto_reloaded');
  } catch {
    // Ignore restricted sessionStorage
  }
  try {
    createRoot(rootEl).render(
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    rootEl.textContent = `Could not start Talking Doro: ${msg}`;
  }
}
