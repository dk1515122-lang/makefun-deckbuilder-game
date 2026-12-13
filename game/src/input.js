// input.js — mouse and keyboard for LANTERNFALL.
// One delegated click listener reads data-action attributes (render.js
// stamps them on every interactive element), so re-rendering the DOM each
// state change never loses a binding. Keys mirror the buttons: 1–9 play
// hand cards, Space/E ends the turn, D opens the deck, M mutes, Esc backs out.

/**
 * Wire input on the app root. `handlers` maps action names to functions
 * receiving (dataset, event); `keys` receives raw key names for shortcuts.
 */
export function bindInput(root, handlers, keys) {
  root.addEventListener('click', (event) => {
    const stopEl = event.target.closest('[data-stop]');
    const actionEl = event.target.closest('[data-action]');
    if (!actionEl) return;
    // Clicks inside a panel should not trigger the overlay behind it.
    if (stopEl && !stopEl.contains(actionEl)) return;
    if (stopEl && actionEl === stopEl.parentElement && event.target !== actionEl) return;
    const action = actionEl.dataset.action;
    if (handlers[action]) {
      event.preventDefault();
      handlers[action](actionEl.dataset, event);
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'e') {
      event.preventDefault();
      keys.endTurn();
    } else if (/^[1-9]$/.test(key)) {
      keys.playHand(Number(key) - 1);
    } else if (key === 'd') keys.toggleDeck();
    else if (key === 'm') keys.toggleMute();
    else if (key === 'escape') keys.escape();
    else if (key === 'enter') keys.confirm();
  });
}

/** Fit the fixed 1280×800 design stage into any window, centred. */
export function fitStage(stageEl) {
  const fit = () => {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
    stageEl.style.transform = `translate(-50%, -50%) scale(${scale})`;
  };
  window.addEventListener('resize', fit);
  fit();
  return fit;
}
