// If a part of the interface crashes (a bug in a menu section…), show a small message in its place
// instead of a blank page. The screen engine is not React: it keeps running behind (see engine/screen/render.js).
import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.silent) return null; // e.g. the background: better nothing than a message over the screen
    return (
      <div className="crash" role="alert">
        <b>{this.props.name || 'This part'} stopped working.</b>
        <span>{String(this.state.error.message || this.state.error)}</span>
        <button className="pill" onClick={() => this.setState({ error: null })}>
          Try again
        </button>
      </div>
    );
  }
}
