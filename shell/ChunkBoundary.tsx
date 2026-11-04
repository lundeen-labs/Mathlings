/**
 * `<ChunkBoundary>`: a calm card in place of a lazy screen that failed to load (its chunk's request was
 * dropped, or it threw while drawing), so the app never goes blank. Before the play screen became a lazy
 * chunk (`shell/boardScreens.ts`) the core play path could not fail this way; now a dropped request would
 * leave an empty page with no way back (wave review, 2026-11-04).
 *
 * The card says one short thing and offers "Try again", which reloads the app (React keeps a failed lazy
 * import's rejection, so only a reload fetches the chunk again). Whatever the shell draws outside the
 * boundary, such as "← Map" and the sound button on the play screen, stays. No spinner, no motion.
 */

import { Component, type ReactNode } from "react";
import { jungleButton } from "../game/environment/ui";

interface ChunkBoundaryProps {
  children: ReactNode;
  /** What "Try again" does; reloading the page by default. */
  onRetry?: () => void;
}

interface ChunkBoundaryState {
  failed: boolean;
}

export default class ChunkBoundary extends Component<ChunkBoundaryProps, ChunkBoundaryState> {
  state: ChunkBoundaryState = { failed: false };

  static getDerivedStateFromError(): ChunkBoundaryState {
    return { failed: true };
  }

  private retry = () => {
    if (this.props.onRetry) this.props.onRetry();
    else window.location.reload();
  };

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div data-testid="chunk-failed" role="alert" className="m-auto flex max-w-sm flex-col items-center gap-3 rounded-[24px] border-[3px] border-jg-ink bg-white px-6 py-4 text-center text-jg-ink">
        <p className="m-0 text-xl font-black">This part did not load.</p>
        <button type="button" data-testid="chunk-retry" onClick={this.retry} className={jungleButton.primary}>
          <span aria-hidden="true">🔄</span> Try again
        </button>
      </div>
    );
  }
}
