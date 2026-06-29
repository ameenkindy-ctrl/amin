import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Automatically intercept and proxy fetch API calls when running as a native Android app (via Capacitor)
const originalFetch = window.fetch;
try {
  Object.defineProperty(window, 'fetch', {
    value: function (input: RequestInfo | URL, init?: RequestInit) {
      if (typeof input === "string" && input.startsWith("/api/")) {
        const isCapacitor = 
          window.location.origin.includes('localhost') || 
          window.location.origin.startsWith('capacitor://') || 
          window.location.origin.startsWith('file://') ||
          !!(window as any).Capacitor;

        if (isCapacitor) {
          const savedUrl = localStorage.getItem("API_BASE_URL");
          // Default live URL of the application's preview backend in AI Studio
          const defaultHost = "https://ais-pre-k4h4mejac5k4mow4qudgui-543217730190.asia-southeast1.run.app";
          const base = (savedUrl || defaultHost).replace(/\/+$/, "");
          
          return originalFetch(base + input, init);
        }
      }
      return originalFetch(input, init);
    },
    writable: true,
    configurable: true
  });
} catch (e) {
  console.warn("Failed to redefine window.fetch with Object.defineProperty, falling back to prototype override:", e);
  try {
    (window as any)._originalFetch = originalFetch;
  } catch (err) {}
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
