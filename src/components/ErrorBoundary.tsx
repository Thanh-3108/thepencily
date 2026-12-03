import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendlyMsg = this.state.errorMessage;
    try {
      const parsed = JSON.parse(this.state.errorMessage) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed?.error) {
        if (parsed.error.toLowerCase().includes('quota')) {
          friendlyMsg =
            'Cloud database daily free-tier quota was exceeded. Quota resets tomorrow, and your local Question Bank remains intact.';
        } else if (parsed.error.toLowerCase().includes('permission')) {
          friendlyMsg = `Database permission check blocked "${parsed.operationType || 'write'}" on ${parsed.path || 'your collection'}. Make sure you are signed in with a verified Google account.`;
        } else {
          friendlyMsg = parsed.error;
        }
      }
    } catch {
      // Plain error message
    }

    return (
      <div className="min-h-screen bg-[#FAF6EE] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FFFDF9] border border-[#E5DAC7] rounded-xl p-6 space-y-4 shadow-lg">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h1 className="text-base font-bold text-[#142B44]">Something went wrong</h1>
              <p className="text-xs text-[#5C5349] leading-relaxed">{friendlyMsg}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, errorMessage: '' });
              window.location.reload();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#142B44] hover:bg-[#0D1E31] rounded-lg"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reload App
          </button>
        </div>
      </div>
    );
  }
}
