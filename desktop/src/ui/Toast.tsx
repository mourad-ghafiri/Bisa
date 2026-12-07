/**
 * Transient confirmations, on sonner.
 *
 * `useToast()` keeps its three methods and `ToastProvider` keeps its place at
 * the top of the tree, so nothing that calls `toast.ok("saved")` had to
 * change. What changed underneath is what the hand-rolled version never did:
 * stacking with a height-aware collapse, swipe to dismiss, pausing the timer
 * while the window is unfocused so a toast raised while you were in another
 * app is still there when you come back, and an `aria-live` region that
 * announces one toast rather than re-reading the stack.
 *
 * A toast may carry **one button** beside its words — an *Undo* for an act
 * that is one click to take back (`ToastOptions.action`). It is sonner's own
 * action: pressing it runs the act and lets the toast go, and a toast that
 * carries one stays long enough to be read and then acted on.
 *
 * The context is kept even though sonner's `toast()` works from anywhere,
 * because it is what makes a missing `<ToastProvider>` throw at the call site
 * instead of dropping messages into a renderer that is not mounted.
 */

import { Toaster, toast as sonner } from "sonner";
import { Component, createContext, useContext, useMemo, type ErrorInfo, type ReactNode } from "react";
import { errorFields, log } from "../log";

/** The one button a toast may carry: its word, and what pressing it does. */
export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  /** A way to take the act back, on the toast itself. */
  action?: ToastAction;
}

interface ToastApi {
  info: (text: string, opts?: ToastOptions) => void;
  ok: (text: string, opts?: ToastOptions) => void;
  error: (text: string, opts?: ToastOptions) => void;
}

const Ctx = createContext<ToastApi | null>(null);

/** Errors linger: they usually need reading, not glancing at. */
const INFO_MS = 3500;
const ERROR_MS = 8000;
/** A toast with a button is read, then acted on: never gone in a glance's time. */
const ACTION_MS = 7000;

/** How a toast is shown: its time, and its button when it carries one. */
function shown(ms: number, opts?: ToastOptions) {
  const action = opts?.action;
  if (!action) return { duration: ms };
  return { duration: Math.max(ms, ACTION_MS), action: { label: action.label, onClick: () => action.onClick() } };
}

/**
 * The same three calls as a module: for the git operations that run in a
 * store rather than a component (ide/04 — a *Committed* toast must land after
 * the panel that started the commit was switched away from). Sonner renders
 * wherever `<Toaster>` is mounted, which is the provider's place at the top
 * of the tree; a call before that mounts is dropped by sonner, not thrown.
 */
export const toaster: ToastApi = Object.freeze({
  info: (t: string, opts?: ToastOptions) => void sonner(t, shown(INFO_MS, opts)),
  ok: (t: string, opts?: ToastOptions) => void sonner.success(t, shown(INFO_MS, opts)),
  error: (t: string, opts?: ToastOptions) => void sonner.error(t, shown(ERROR_MS, opts)),
});

const BASE =
  "pointer-events-auto flex w-full items-start gap-2 rounded-control border px-3 py-2 text-xs shadow-lg";

/**
 * The toast's button, at its trailing edge: drawn in the toast's own ink —
 * `currentColor` for its edge and its wash — so it sits right on the plain,
 * the success and the error ground alike without a colour of its own.
 */
const ACTION =
  "anim -my-0.5 ml-auto shrink-0 self-center rounded-control border border-current/25 px-2 py-0.5 text-2xs font-semibold outline-none hover:bg-current/10 focus-visible:ring-1 focus-visible:ring-current";

/**
 * The rail's own boundary, silent: it is mounted above every screen's and
 * every overlay's boundary, so a throw in it used to reach the root and
 * take the window. A rail that threw draws nothing until the next mount;
 * the line is in the log. Not the kit's `ErrorBoundary`, which toasts
 * through this very rail.
 */
class RailBoundary extends Component<{ children: ReactNode }, { fell: boolean }> {
  state = { fell: false };

  static getDerivedStateFromError(): { fell: boolean } {
    return { fell: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    log.error("view", "the toast rail crashed", { ...errorFields(error), component_stack: info.componentStack ?? undefined });
  }

  render(): ReactNode {
    return this.state.fell ? null : this.props.children;
  }
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const api = useMemo<ToastApi>(() => toaster, []);

  return (
    <Ctx.Provider value={api}>
      {children}
      <RailBoundary>
      <Toaster
        position="bottom-center"
        // Above the window's footer, whatever its density: sonner's own 24px
        // put a toast over the status bar's meters.
        offset={{ bottom: "calc(var(--spacing-chrome) + 0.75rem)" }}
        // Sonner's own light/dark switch reads the OS, which is the wrong
        // source once a theme can be chosen. Unstyled toasts painted from our
        // roles follow whichever theme is mounted, for free.
        toastOptions={{
          unstyled: true,
          classNames: {
            toast: `${BASE} border-border bg-surface text-text`,
            success: `${BASE} border-transparent bg-ok-soft text-ok`,
            error: `${BASE} border-transparent bg-danger-soft text-danger`,
            actionButton: ACTION,
          },
        }}
      />
      </RailBoundary>
    </Ctx.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
