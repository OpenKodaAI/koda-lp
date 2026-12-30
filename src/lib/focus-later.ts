/**
 * Moves focus after React has painted a change. Use it when the button that was pressed disappears,
 * so a keyboard never falls back to the top of the page. The first selector that matches wins.
 */
export function focusLater(root: HTMLElement | null, ...selectors: string[]): void {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      for (const selector of selectors) {
        const node = root?.querySelector<HTMLElement>(selector);
        if (node) {
          node.focus({ preventScroll: true });
          return;
        }
      }
    }),
  );
}
