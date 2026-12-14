import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './Button';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/** Holographic HUD Glitch ErrorBoundary for runtime fault recovery. */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected workspace error' };
  }

  componentDidCatch(error: Error) {
    console.error('StudyOS ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#05060A] text-[#F1F5F9] flex items-center justify-center p-6">
          <div className="max-w-md w-full apple-glass rounded-[24px] p-8 border border-danger/40 shadow-hud-crimson space-y-4 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-danger/15 border border-danger/40 flex items-center justify-center text-danger animate-pulse">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <p className="text-[11px] font-mono uppercase tracking-widest text-danger">
              SYSTEM_FAULT // RECOVERY_MODE
            </p>
            <h1 className="font-heading text-xl font-bold text-foreground">
              Holographic Module Interrupted
            </h1>
            <p className="text-xs text-muted-foreground font-mono bg-muted/40 p-3 rounded-xl border border-border">
              {this.state.message}
            </p>
            <Button
              onClick={() => window.location.reload()}
              icon={<RotateCcw className="w-4 h-4" />}
              className="w-full"
            >
              Reboot Workspace
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
