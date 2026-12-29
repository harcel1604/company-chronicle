import { Component, type ReactNode } from 'react';

/** Last safety net: unexpected data shows a message, not a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="mx-auto max-w-xl p-8">
        <p>This file could not be displayed.</p>
        <button className="mt-3 rounded border border-slate-400 px-3 py-2" onClick={() => location.reload()}>Reload the sample</button>
      </div>
    );
  }
}
