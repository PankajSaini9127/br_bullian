import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { BrowserRouter } from 'react-router-dom';

// Number inputs: mouse wheel aur Up/Down arrow key se value change na ho
document.addEventListener(
  'wheel',
  (e) => {
    const el = e.target;
    if (el && el.tagName === 'INPUT' && el.type === 'number') el.blur();
    const active = document.activeElement;
    if (active && active.tagName === 'INPUT' && active.type === 'number') active.blur();
  },
  { passive: true, capture: true }
);
document.addEventListener(
  'keydown',
  (e) => {
    const el = e.target;
    if (
      el && el.tagName === 'INPUT' && el.type === 'number' &&
      (e.key === 'ArrowUp' || e.key === 'ArrowDown')
    ) {
      e.preventDefault();
    }
  },
  true
);

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
