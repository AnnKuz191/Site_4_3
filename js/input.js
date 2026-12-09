// input.js — клавиатура
export class Input {
    constructor() {
        this.nextPressed = false;
        this.pausePressed = false;

        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space' || e.code === 'Enter') {
                this.nextPressed = true;
                e.preventDefault();
            }
            if (e.code === 'KeyP' || e.code === 'Escape') {
                this.pausePressed = true;
            }
        });
    }

    consumeNext() { const v = this.nextPressed; this.nextPressed = false; return v; }
    consumePause() { const v = this.pausePressed; this.pausePressed = false; return v; }
    reset() { this.nextPressed = false; this.pausePressed = false; }
}