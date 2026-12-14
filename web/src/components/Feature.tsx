import { Component, Suspense, type ReactNode } from 'react';

/** Keep the desk alive if an optional panel can't load, e.g. a tab that was
 * left open across a server update. Never reload over an unsaved edit. */
export class Feature extends Component<{ name: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    const { name, children } = this.props;
    if (this.state.failed)
      return (
        <div className="callout caution" role="alert">
          <strong>Couldn’t open the {name}.</strong>
          <p>Make sure Blockfall is running. Save any edits before reloading.</p>
          <button className="btn small" onClick={() => location.reload()}>
            Reload Blockfall
          </button>
        </div>
      );
    return (
      <Suspense
        fallback={
          <div className="page-loading" role="status">
            Opening the {name}…
          </div>
        }
      >
        {children}
      </Suspense>
    );
  }
}
