import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

const F = window.FEST || {};
const C = F.COLORS || {};
const rs = document.documentElement.style;
if (C.background) rs.setProperty('--bg', C.background);
if (C.maroon) rs.setProperty('--maroon', C.maroon);
if (C.gold) rs.setProperty('--gold', C.gold);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
