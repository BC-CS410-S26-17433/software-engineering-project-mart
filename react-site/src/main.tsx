import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { installSecurityAuditGlobal } from './utils/securityAudit';
import { initDatabase } from './db/init';

// Expose `window.__martSecurityAudit()` so operators can inspect the
// security audit ring buffer from devtools without importing anything.
installSecurityAuditGlobal();

// Migrate any pre-existing localStorage data into IndexedDB and, when
// applicable, repopulate localStorage from IndexedDB so the synchronous
// hooks render the user's saved state on first paint. If IndexedDB is
// unavailable this resolves quickly with no effect.
void initDatabase().finally(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
});
