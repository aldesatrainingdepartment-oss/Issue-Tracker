import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let display = 'An unexpected error occurred. Please reload the page.';
    if (error.message.includes('Quota exceeded')) {
      display = 'Daily database quota exceeded. It resets at midnight Pacific time.';
    } else if (error.message.includes('Missing or insufficient permissions')) {
      display = 'Unable to access the tracker right now. Please try again in a moment.';
    }
    return { hasError: true, message: display };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Uncaught error:', error, info);
  }

  private handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg)] text-[var(--ink)]">
          <div className="max-w-md w-full bg-[var(--surface)] border border-[var(--line)] rounded-lg p-8 text-center">
            <AlertTriangle className="w-8 h-8 text-[var(--bad)] mx-auto mb-4" aria-hidden="true" />
            <h1 className="text-2xl font-extrabold mb-2">Something went wrong</h1>
            <p className="text-sm text-[var(--muted)] mb-6 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-[var(--accent)] text-[var(--on-accent)] text-sm font-semibold hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCw className="w-4 h-4" aria-hidden="true" />
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
