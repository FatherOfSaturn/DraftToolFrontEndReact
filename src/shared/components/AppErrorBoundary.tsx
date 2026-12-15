import { Component, type ErrorInfo, type ReactNode } from 'react';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  error: Error | null;
}

/**
 * Last line of defense around the routed page. Without a boundary, any render
 * error in a page unmounts the whole React tree and leaves a blank screen.
 * This keeps the shell rendered, logs the error (which the Eruda console
 * captures), and offers a reload.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ui] Unhandled render error', error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.error) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-dim p-md">
        <div className="max-w-lg w-full bg-surface-container-low border border-outline-variant/40 rounded-2xl p-lg flex flex-col gap-md">
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-error text-3xl">error</span>
            <h1 className="font-headline-md text-headline-md text-on-surface">Something went wrong</h1>
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant">
            This page hit an unexpected error. Reloading usually fixes it. If a lobby or draft was
            in progress, its link still works.
          </p>
          <pre className="text-xs text-error bg-surface-container-lowest rounded-lg p-sm overflow-x-auto whitespace-pre-wrap break-words">
            {this.state.error.message}
          </pre>
          <button
            type="button"
            className="self-start px-md py-2 rounded-lg bg-primary text-on-primary font-label-md hover:brightness-110 transition-all active:scale-95"
            onClick={() => window.location.reload()}
          >
            Reload
          </button>
        </div>
      </div>
    );
  }
}
