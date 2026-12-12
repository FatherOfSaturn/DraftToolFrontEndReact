import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './app/App';
import { initDebugConsole } from './shared/lib/debugConsole';
import './styles/stitch.css';

void initDebugConsole().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
});
