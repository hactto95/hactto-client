import React, { Component, useEffect, useState } from 'react';

interface RouteErrorBoundaryProps {
  resetKey?: string;
  children: React.ReactNode;
}

interface RouteErrorBoundaryState {
  hasError: boolean;
  isChunkError: boolean;
}

const isChunkLoadError = (error: unknown): boolean => {
  if (!error) return false;
  const message = error instanceof Error ? error.message : String(error);
  return (
    /Failed to fetch dynamically imported module/i.test(message) ||
    /Importing a module script failed/i.test(message) ||
    /Loading chunk/i.test(message) ||
    /ChunkLoadError/i.test(message)
  );
};

export class RouteErrorBoundary extends Component<
  RouteErrorBoundaryProps,
  RouteErrorBoundaryState
> {
  constructor(props: RouteErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, isChunkError: false };
  }

  static getDerivedStateFromError(error: unknown): RouteErrorBoundaryState {
    return {
      hasError: true,
      isChunkError: isChunkLoadError(error),
    };
  }

  componentDidUpdate(prevProps: RouteErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, isChunkError: false });
    }
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    console.error('[RouteErrorBoundary]', error, info);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, isChunkError: false });
  };

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 flex max-w-md flex-col items-center rounded-2xl border border-glass-border bg-card p-6 text-center shadow-glass">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-amber-500/25 bg-amber-500/12 text-amber-500">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <h2 className="text-base font-bold text-main">
            {this.state.isChunkError
              ? '페이지를 불러오는 데 실패했습니다'
              : '화면 표시 중 오류가 발생했습니다'}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            {this.state.isChunkError
              ? '네트워크가 일시적으로 불안정하거나 새 버전이 배포되었을 수 있습니다. 다시 시도하거나 새로고침해 주세요.'
              : '잠시 후 다시 시도하거나 페이지를 새로고침해 주세요.'}
          </p>
          <div className="mt-5 flex items-center gap-2.5">
            <button
              type="button"
              onClick={this.handleRetry}
              className="cursor-pointer rounded-xl border border-glass-border bg-surface px-4 py-2 text-xs font-bold text-main transition-colors hover:bg-surface-hover"
            >
              다시 시도
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="cursor-pointer rounded-xl border border-primary-cyan/40 bg-primary-cyan px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90"
            >
              새로고침
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Delays showing the loading indicator by 150ms to prevent flicker on fast route loads.
 */
export function RouteLoadingFallback() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 150);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) {
    return <div className="min-h-[320px]" />;
  }

  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center gap-3">
      <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-primary-cyan/15 border-t-primary-cyan" />
      <span className="text-xs font-semibold text-muted">
        화면을 불러오는 중...
      </span>
    </div>
  );
}
