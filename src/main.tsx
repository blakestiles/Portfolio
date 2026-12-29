import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { playOpening } from './lib/opening';
import './styles.css';

playOpening();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
