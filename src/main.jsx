import { Component, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  handleReset = () => {
    try {
      localStorage.removeItem('briefready_state_v1');
    } catch {
      // Ignore storage errors
    }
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

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
