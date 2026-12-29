import { Component, computed, inject, signal } from '@angular/core';
import { GameStore } from './game/game-store';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: {
    '(document:keydown)': 'onKeydown($event)',
    '(document:visibilitychange)': 'game.refreshDaily()',
  },
})
export class App {
  protected readonly game = inject(GameStore);
  protected readonly copied = signal(false);
  protected readonly keyboard = [
    [...'qwertyuiop'],
    [...'asdfghjkl'],
    ['Enter', ...'zxcvbnm', 'Backspace'],
  ];
  protected readonly winRate = computed(() => {
    const { played, won } = this.game.stats();
    return played ? Math.round((won / played) * 100) : 0;
  });

  protected onKeydown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    if (target instanceof Element) {
      // Let the help dialog and focused buttons handle their own keys.
      if (target.closest('dialog')) return;
      if (event.key === 'Enter' && target.closest('button')) return;
    }
    this.game.press(event.key);
  }

  protected tapKey(event: Event, key: string): void {
    this.game.press(key);
    // Drop focus after a mouse or touch tap, so that a physical Enter submits
    // the guess. Keyboard activation has detail 0 and keeps its focus.
    if ((event as MouseEvent).detail > 0) (event.currentTarget as HTMLElement).blur();
  }

  protected play(event: Event, mode: 'daily' | 'practice'): void {
    this.copied.set(false);
    if (mode === 'daily') this.game.startDaily();
    else this.game.startPractice();
    (event.currentTarget as HTMLElement).blur();
  }

  protected async share(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.game.shareText());
      this.copied.set(true);
    } catch {
      this.game.message.set('Could not copy the result');
    }
  }
}
