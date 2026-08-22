import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in ErrorBoundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="flex flex-col items-center justify-center p-8 bg-obsidian-900 border border-red-500/20 rounded-xl h-full min-h-[300px]">
          <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Component Crashed</h2>
          <p className="text-obsidian-300 text-center mb-6 max-w-md">
            An unexpected error occurred while rendering this widget. The rest of the dashboard is still active.
          </p>
          <div className="bg-obsidian-950 p-4 rounded text-left w-full overflow-auto max-h-48 mb-6 border border-obsidian-800 font-mono text-xs text-red-400">
            {this.state.error?.message}
          </div>
          <button type="button"
            onClick={() => this.setState({ hasError: false, error: null })}
            className="flex items-center space-x-2 px-4 py-2 bg-obsidian-800 hover:bg-obsidian-700 text-white rounded-lg transition-colors border border-obsidian-700"
          >
            <RefreshCcw className="w-4 h-4" />
            <span>Try Again</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
