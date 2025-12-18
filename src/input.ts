import { keys } from './state';

export function setupInputHandlers(): void {
  window.addEventListener('keydown', (e: KeyboardEvent) => {
    keys[e.key] = true;
    if (e.key === ' ') {
      e.preventDefault();
    }
  });

  window.addEventListener('keyup', (e: KeyboardEvent) => {
    keys[e.key] = false;
  });
}
