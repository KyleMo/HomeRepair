"use client";
import { Component, ReactNode } from "react";
import PortalError from "./PortalError";

type Props = { phone?: string | null; children: ReactNode };
type State = { hasError: boolean };

/**
 * Catches anything that throws while rendering the form, so a bug in one step
 * shows the "please call us" screen instead of a blank modal. Has to be a
 * class — React only offers error boundaries as class components.
 */
class ErrorBoundary extends Component<Props, State> {
    state: State = { hasError: false };

    static getDerivedStateFromError(): State {
        return { hasError: true };
    }

    componentDidCatch(error: unknown) {
        console.error("[portal] render error", error);
    }

    render() {
        if (this.state.hasError) return <PortalError phone={this.props.phone} />;
        return this.props.children;
    }
}

export default ErrorBoundary;
