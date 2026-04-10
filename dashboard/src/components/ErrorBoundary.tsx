import { Component, type ReactNode } from "react";

interface Props { children: ReactNode; }
interface State { error: Error | null; info: string | null; }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, info: null };

  static getDerivedStateFromError(error: Error): State {
    return { error, info: null };
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    this.setState({ error, info: info.componentStack ?? null });
    // eslint-disable-next-line no-console
    console.error("[ErrorBoundary]", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{
          position: "fixed", inset: 0, padding: 24, overflow: "auto",
          background: "#0a0a0a", color: "#ff4444", fontFamily: "ui-monospace, monospace",
          fontSize: 12, lineHeight: 1.5, zIndex: 99999,
        }}>
          <h1 style={{ color: "#ff2a2a", fontSize: 14, marginBottom: 12 }}>
            RUNTIME ERROR
          </h1>
          <div style={{ color: "#ffaa00", marginBottom: 12 }}>
            {this.state.error.name}: {this.state.error.message}
          </div>
          <pre style={{ color: "#888", whiteSpace: "pre-wrap", marginBottom: 16 }}>
            {this.state.error.stack}
          </pre>
          {this.state.info && (
            <>
              <div style={{ color: "#ffaa00", marginBottom: 8 }}>Component stack:</div>
              <pre style={{ color: "#666", whiteSpace: "pre-wrap" }}>
                {this.state.info}
              </pre>
            </>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}
