import { runUrl } from '../learningRun';
import { LearningRuns } from './LearningRuns';
import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { useCurriculum } from '../App';
import { flushEditors } from '../router';
import { allowUnload, interruptionWarning } from '../unloadGuard';
import { Icon } from './Icon';
import { t } from '../i18n';

export function AppMenu({ theme, cycle }: { theme: string; cycle: () => void }) {
  const { data, refresh } = useCurriculum();
  const [error, setError] = useState('');
  const [runs, show] = useState(false);
  const root = useRef<HTMLDetailsElement>(null);
  const unlocked = data?.settings.unlockAll;
  useEffect(() => {
    const hide = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) root.current.open = false;
    };
    document.addEventListener('pointerdown', hide);
    return () => document.removeEventListener('pointerdown', hide);
  }, []);

  async function stop() {
    const warning = interruptionWarning();
    const stopMessage = 'Save your code and stop Blockfall? You can start it again with "npm run app".';
    if (!confirm(warning ? warning + '\n\n' + stopMessage : stopMessage)) return;
    try {
      await flushEditors();
      window.dispatchEvent(new Event('blockfall:stop'));
      const response = await fetch('/api/shutdown', { method: 'POST' });
      if (!response.ok) throw new Error('The server could not stop. Try again.');
      allowUnload();
      document.body.innerHTML =
        '<p style="font-family:system-ui;padding:40px">Blockfall stopped. You can close this window.</p>';
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      {runs && <LearningRuns dismiss={() => show(false)} />}
      <details
        ref={root}
        className="menu app-menu"
        onKeyDown={(e) => {
          if (e.key === 'Escape' && root.current) {
            root.current.open = false;
            root.current.querySelector('summary')?.focus();
          }
        }}
      >
        <summary className="icon-btn" aria-label="App settings" title="App settings">
          <Icon name="settings" size={18} />
        </summary>
        <div className="menu-pop card">
          <button className="setting-row" onClick={cycle}>
            <Icon name={theme === 'auto' ? 'auto' : theme === 'dark' ? 'dark' : 'light'} />
            Theme <b>{theme === 'auto' ? 'System' : theme === 'dark' ? 'Dark' : 'Light'}</b>
          </button>
          <button
            className="setting-row runs-row"
            onClick={() => {
              if (root.current) root.current.open = false;
              show(true);
            }}
          >
            <Icon name="book" /> Learning runs{' '}
            <b title={data?.learningRun?.name}>{data?.learningRun?.name}</b>
          </button>
          <button
            className="setting-row"
            onClick={async () => {
              if (
                !unlocked &&
                !confirm('Unlock all drills? Steps you skipped will start with earlier reference code.')
              )
                return;
              try {
                await api.settings({ unlockAll: !unlocked });
                await refresh();
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            <Icon name="lock" /> {unlocked ? 'Restore drill order' : 'Unlock all drills'}
          </button>
          <a
            className="setting-row"
            href={runUrl('/api/progress/export')}
            download
            title={t('progress.exportNote')}
          >
            <Icon name="file" />
            {t('progress.export')}
          </a>
          <hr />
          <button className="setting-row" onClick={stop}>
            <Icon name="power" />
            Stop Blockfall
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
      </details>
    </>
  );
}
