import { createRoot } from 'react-dom/client';
import { App } from './App';
import './style.css';
import './standalone.css';

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {
            /* offline support is a bonus, never a blocker */
        });
    });
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<App />);
