import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@renderer/styles/variables.css';
import '@renderer/styles/themes/dark.css';
import '@renderer/styles/themes/light.css';
import '@renderer/styles/global.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
