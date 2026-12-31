/** Folding up takes less (asks.css); in a tab that is left meanwhile no animation ends. */
const foldMs = 300;

function closeNow(dialog: HTMLDialogElement) {
  dialog.removeAttribute('data-leaves');
  if (!dialog.open) return;
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
}

/**
 * Closes a question as it opened: the panel folds up and the page lightens (asks.css: data-leaves), and only then is
 * the dialog closed. Asked again meanwhile (`openAsking`), it stays.
 */
export async function closeGently(dialog: HTMLDialogElement | null) {
  if (!dialog?.open || dialog.hasAttribute('data-leaves')) return;
  if (
    typeof dialog.getAnimations !== 'function' ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    closeNow(dialog);
    return;
  }
  dialog.setAttribute('data-leaves', '');
  await Promise.race([
    Promise.allSettled(
      dialog.getAnimations({ subtree: true }).map(({ finished }) => finished),
    ),
    new Promise((over) => setTimeout(over, foldMs)),
  ]);
  if (dialog.hasAttribute('data-leaves')) closeNow(dialog);
}

/** Opens a question over the page, or lets one just folding up stand again. */
export function openAsking(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  dialog.removeAttribute('data-leaves');
  if (dialog.open) return;
  // Where the page cannot show a modal (an old browser, the tests' DOM), the dialog simply opens.
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}
