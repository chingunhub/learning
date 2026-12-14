import type { PickerStart } from './FilePicker';
import { useState } from 'react';
import { isBoolean, useMedia, usePreference } from './preferences';
import { useWindowPane } from './useWindowPane';

export type Pane = 'brief' | 'preview' | 'code';

export function useWorkbench(hasGame: boolean) {
  const mobile = useMedia('(max-width: 720px)');
  const compact = useMedia('(max-width: 1080px)');
  const [withBrief, setBrief] = usePreference('blockfall-work-brief', true, isBoolean);
  const [withPreview, setPreview] = usePreference('blockfall-work-preview', true, isBoolean);
  const [focus, setFocus] = useState<Pane | null>(null);
  const [primary, setPrimary] = useState<Pane>('brief');
  const [output, setOutput] = useState(false);
  const [picker, setPicker] = useState<PickerStart | false>(false);
  const [tools, setTools] = useState(false);
  const win = useWindowPane('Blockfall · Live preview', 560, 800);
  const reader = useWindowPane('Blockfall · Lesson and drill', 640, 825);
  const canRead = !reader.detached;
  const canShow = hasGame && !win.detached;
  const away = (which: Pane | null) => (which === 'preview' ? !canShow : which === 'brief' && !canRead);
  const pane = away(primary) ? 'code' : primary;
  const solo = mobile ? pane : away(focus) ? null : focus;
  const brief = canRead && (solo ? solo === 'brief' : compact ? pane === 'brief' : withBrief);
  const preview = canShow && (solo ? solo === 'preview' : compact ? pane === 'preview' : withPreview);
  const code = !solo || solo === 'code';

  function choose(next: Pane) {
    if (next === 'preview' && win.detached) return win.focus();
    if (next === 'brief' && reader.detached) return reader.focus();
    if (mobile) return setPrimary(next);
    if (next === 'code') {
      if (compact && !focus && pane === 'code') setPrimary(canRead ? 'brief' : canShow ? 'preview' : 'code');
      else setFocus(focus === 'code' ? null : 'code');
      return;
    }
    setFocus(null);
    if (compact) setPrimary(next === pane && !focus ? 'code' : next);
    else if (next === 'brief') setBrief(!!focus || !withBrief);
    else setPreview(!!focus || !withPreview);
  }
  function showEditor() {
    setFocus(null);
    if (mobile) setPrimary('code');
  }
  function showPreview() {
    if (!hasGame) return;
    if (win.detached) return win.focus();
    setFocus(null);
    if (compact) setPrimary('preview');
    else setPreview(true);
  }
  function showBrief() {
    if (reader.detached) return reader.focus();
    setFocus(null);
    if (compact) setPrimary('brief');
    else setBrief(true);
  }
  function showResults() {
    if (!code) showEditor();
    setOutput(true);
  }
  function popBrief() {
    setFocus(null);
    reader.detach();
  }
  function popOut() {
    setFocus(null);
    win.detach();
  }
  return {
    brief,
    preview,
    code,
    solo,
    mobile,
    compact,
    output,
    picker,
    tools,
    win,
    reader,
    popBrief,
    setOutput,
    setPicker,
    setTools,
    choose,
    showEditor,
    showPreview,
    showBrief,
    showResults,
    popOut,
    expand: (which: Pane) => setFocus(solo === which ? null : which),
  };
}
