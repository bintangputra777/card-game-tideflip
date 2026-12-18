// Keyboard controls. Mouse/touch are handled by click delegation in main.js
// (every interactive element carries a data-action attribute).
export function bindKeyboard(handlers) {
  window.addEventListener('keydown', (e) => {
    const key = e.key;
    if (key >= '1' && key <= '8') { handlers.selectCard(Number(key) - 1); return; }
    switch (key) {
      case 'ArrowLeft': handlers.moveLane(-1); e.preventDefault(); break;
      case 'ArrowRight': handlers.moveLane(1); e.preventDefault(); break;
      case 'Enter': handlers.confirmLane(); break;
      case 'f': case 'F': handlers.flip(); break;
      case ' ': handlers.endTurn(); e.preventDefault(); break;
      case 'Escape': handlers.escape(); break;
      case 'm': case 'M': handlers.mute(); break;
      default: break;
    }
  });
}
