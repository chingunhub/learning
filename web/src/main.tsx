import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';
import './components/windowCheck.css';
import { installPresence } from './presence';
import { installUnloadGuard } from './unloadGuard';

installUnloadGuard();
const stopPresence = installPresence();

const root = createRoot(document.getElementById('root')!);
root.render(<App />);

// A browser can keep this tab around after a manual stop. Unmount the editor,
// pop-outs and voice call and release the window lock before a future relaunch.
window.addEventListener('blockfall:stopped', () => {
  stopPresence();
  root.render(
    <main style={{ margin: '12vh auto', maxWidth: 460, padding: 24 }}>
      <h1 style={{ fontSize: 24 }}>Blockfall stopped</h1>
      <p>Your progress is saved. Press <kbd>{navigator.platform.startsWith('Mac') ? '⌘W' : 'Ctrl+W'}</kbd> to close this window.</p>
      <p>Open Blockfall from the desktop icon to continue.</p>
    </main>,
  );
}, { once: true });
