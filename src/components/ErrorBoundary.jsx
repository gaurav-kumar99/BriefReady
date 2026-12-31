import { Component } from 'react';
import { clearSavedState } from '../utils/storage.js';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  handleReset = () => {
    clearSavedState();
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FDFBD4] p-4 text-[#38240D] dark:bg-[#38240D] dark:text-[#FDFBD4]">
          <div className="max-w-md space-y-4 border-t border-[#38240D]/15 pt-6 text-center dark:border-[#FDFBD4]/15">
            <h1 className="font-serif-display text-2xl">Something went wrong</h1>
            <p className="text-sm text-[#713600] dark:text-[#FDFBD4]/85">
              BriefReady encountered an unexpected display error. Your theme preference is safe.
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="rounded-sm bg-[#C05800] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#FDFBD4] transition hover:bg-[#A64B00] focus:outline-none focus:ring-2 focus:ring-[#C05800] focus:ring-offset-2"
            >
              Reset saved work &amp; reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
