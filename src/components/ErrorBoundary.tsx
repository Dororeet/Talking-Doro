import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  public state: State = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Unexpected error while loading Doro.',
    };
  }

  public componentDidCatch(error: Error): void {
    // Keep console error clean & informative
    console.error('Talking Doro render error:', error);
  }

  public render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-[#f6edf3] p-6 text-center text-[#2b1b2e]">
          <div className="doro-card max-w-md rounded-3xl p-6">
            <img
              src="/assets/aistudio/Doro_chilling_3_2db328d9.png"
              alt="Doro"
              className="mx-auto mb-3 h-28 w-28 object-contain"
            />
            <h1 className="font-display text-2xl font-bold">Oops! Doro tripped</h1>
            <p className="mt-2 text-sm font-semibold text-[#614c69]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="doro-btn font-display mt-4 rounded-xl border-2 border-[#2b1b2e] bg-[#f7b3d6] px-6 py-2.5 text-sm font-bold shadow-[0_3px_0_#2b1b2e] cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
