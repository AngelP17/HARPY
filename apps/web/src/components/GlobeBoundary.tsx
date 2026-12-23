"use client";

import { Component, type ReactNode } from "react";
import css from "./app.module.css";

interface State {
  failed: boolean;
}

// Cesium throws while creating its widget when the browser has no WebGL. Without a boundary that
// error unmounts the whole app, including the panels that don't need the globe.
export default class GlobeBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className={css.globe}>
        <div className={css.globeUnavailable} role="status">
          <p>The 3D globe could not start. It needs WebGL, which may be off or unsupported in this browser.</p>
          <p className={css.muted}>The events, inspector, sources and timeline still show the recorded data.</p>
        </div>
      </div>
    );
  }
}
