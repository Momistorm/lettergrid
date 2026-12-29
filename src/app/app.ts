import { Component, inject } from '@angular/core';
import { GameStore } from './game/game-store';
import { PASSWORD, WORDS } from './riddle';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '(document:keydown)': 'onKeydown($event)' },
})
export class App {
  protected readonly game = inject(GameStore);
  protected readonly wordCount = WORDS.length;
  protected readonly password = PASSWORD;
  protected readonly keyboard = [
    [...'qwertyuiop'],
    [...'asdfghjkl'],
    ['Enter', ...'zxcvbnm', 'Backspace'],
  ];

  protected onKeydown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    // A focused button already reacts to Enter by itself.
    const onButton = event.target instanceof Element && event.target.closest('button');
    if (event.key === 'Enter' && (onButton || event.repeat)) return;
    this.game.press(event.key);
  }

  protected tapKey(event: Event, key: string): void {
    this.game.press(key);
    // Drop focus after a mouse or touch tap, so that a physical Enter submits
    // the guess. Keyboard activation has detail 0 and keeps its focus.
    if ((event as MouseEvent).detail > 0) (event.currentTarget as HTMLElement).blur();
  }
}
