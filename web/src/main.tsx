import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';
import { installPresence } from './presence';
import { installUnloadGuard } from './unloadGuard';

installUnloadGuard();
installPresence();

createRoot(document.getElementById('root')!).render(<App />);
