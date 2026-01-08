import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';
import { initializeGTM } from './lib/gtm';
import { inject } from '@vercel/analytics';

// Initialize Vercel Web Analytics
inject();

// Initialize GTM
initializeGTM('GTM-PXVX7V6X');

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
