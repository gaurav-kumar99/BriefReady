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
        <div className="flex min-h-screen items-center justify-center bg-[#f2eee6] p-4 text-[#14161a] dark:bg-[#14161a] dark:text-[#f2eee6]">
          <div className="max-w-md space-y-4 rounded-xl border border-[#e4ded2] bg-[#faf8f4] p-6 text-center shadow-sm dark:border-[#2b2f36] dark:bg-[#1b1e23]">
            <h1 className="text-lg font-bold">Something went wrong</h1>
            <p className="text-sm text-[#4f5053] dark:text-[#c8c4bc]">
              BriefReady encountered an unexpected display error. Your theme preference is safe.
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="rounded-lg bg-[#ff5a36] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#e84b29] focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:ring-offset-2"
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
