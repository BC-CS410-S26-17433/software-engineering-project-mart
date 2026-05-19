import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { installSecurityAuditGlobal } from './utils/securityAudit';

// Expose `window.__martSecurityAudit()` so operators can inspect the
// security audit ring buffer from devtools without importing anything.
installSecurityAuditGlobal();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
