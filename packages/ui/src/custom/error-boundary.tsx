"use client";

import * as React from "react";

/**
 * Limite d'erreur : une erreur de rendu dans `children` affiche `fallback` au lieu de faire tomber toute la page.
 * `fallback` reçoit `reset`, qui réaffiche `children` (après avoir corrigé la cause, ex. recharger un module).
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: (reset: () => void) => React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  reset = () => this.setState({ failed: false });

  render() {
    return this.state.failed ? this.props.fallback(this.reset) : this.props.children;
  }
}
