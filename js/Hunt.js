
// Hunt.js — поиск улик на фоне леса
export class Hunt {
    constructor(canvas, onComplete, onProgress) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.onComplete = onComplete;
        this.onProgress = onProgress || (() => {});

        this.active = false;
        this.lastTime = 0;
        this.rafId = null;

        this.timeLeft = 0;
        this.timeLimit = 25;
        this.targets = [];
        this.decoys = [];
        this.found = 0;
        this.misses = 0;
        this.flash = 0;

        
        this.background = new Image();
        this.background.src = 'assets/bg_forest_search_mood.png';
        this.backgroundLoaded = false;

        this.background.onload = () => {
            this.backgroundLoaded = true;


            if (this.config) this._prepareTargets(this.config);
            if (this.active) this.render();
        };

        this.background.onerror = () => {
            console.error('Не удалось загрузить фон поиска:', this.background.src);
        };

        this.config = null;

        this._bindClick();

        this._resizeObserver = new ResizeObserver(() => {
            this._resizeCanvas();
        });

        this._resizeObserver.observe(canvas);
    }

    _resizeCanvas() {
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        this.canvas.width = Math.round(rect.width * dpr);
        this.canvas.height = Math.round(rect.height * dpr);

        if (this.config) this._prepareTargets(this.config);
        if (this.active) this.render();
    }

    start(config) {
        this.canvas.classList.remove('hidden');
        this.config = config;

        this._resizeCanvas();

        if (!this.canvas.width || !this.canvas.height) {
            requestAnimationFrame(() => {
                this._resizeCanvas();
                this._startInternal(config);
            });
        } else {
            this._startInternal(config);
        }
    }

    _getBackgroundRect(W, H) {

        if (!this.backgroundLoaded ||
            !this.background.naturalWidth ||
            !this.background.naturalHeight) {
            return { x: 0, y: 0, width: W, height: H };
        }

        const scale = Math.max(
            W / this.background.naturalWidth,
            H / this.background.naturalHeight
        );

        const width = this.background.naturalWidth * scale;
        const height = this.background.naturalHeight * scale;

        return {
            x: (W - width) / 2,
            y: (H - height) / 2,
            width,
            height
        };
    }

    _prepareTargets(config) {
        const W = this.canvas.width;
        const H = this.canvas.height;
        const dpr = this.canvas.width /
            (this.canvas.getBoundingClientRect().width || 1);
        const imageRect = this._getBackgroundRect(W, H);


        this.targets = config.targets.map(p => ({
            ...p,
            x: imageRect.x + p.x * imageRect.width,
            y: imageRect.y + p.y * imageRect.height,
            r: (p.r || 22) * dpr,
            found: false,
            pulse: Math.random() * Math.PI * 2
        }));

        this.decoys = (config.decoys || []).map(p => ({
            ...p,
            x: imageRect.x + p.x * imageRect.width,
            y: imageRect.y + p.y * imageRect.height,
            r: (p.r || 18) * dpr,
            pulse: Math.random() * Math.PI * 2
        }));
    }

    _startInternal(config) {
        this._prepareTargets(config);

        this.found = 0;
        this.misses = 0;
        this.timeLeft = config.timeLimit || 25;
        this.timeLimit = this.timeLeft;
        this.flash = 0;
        this.lastTime = 0;
        this.active = true;

        this._loop(performance.now());
    }

    stop() {
        this.active = false;
        this.canvas.classList.add('hidden');

        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
    }

    _bindClick() {
        const handlePointer = (e) => {
            if (!this.active) return;

            const rect = this.canvas.getBoundingClientRect();
            const sx = this.canvas.width / rect.width;
            const sy = this.canvas.height / rect.height;

            this._hitTest(
                (e.clientX - rect.left) * sx,
                (e.clientY - rect.top) * sy
            );
        };

        this.canvas.addEventListener('pointerdown', handlePointer);
    }

    _hitTest(x, y) {
        const dpr = this.canvas.width /
            (this.canvas.getBoundingClientRect().width || 1);


        for (const target of this.targets) {
            if (target.found) continue;


            if (Math.hypot(x - target.x, y - target.y) <= target.r + 13 * dpr) {
                target.found = true;
                this.found++;

                this.onProgress({
                    type: 'found',
                    found: this.found,
                    total: this.targets.length
                });

                this._checkWin();
                return;
            }
        }


        let hitDecoy = false;

        for (const decoy of this.decoys) {
            if (Math.hypot(x - decoy.x, y - decoy.y) <= decoy.r + 10 * dpr) {
                hitDecoy = true;
                break;
            }
        }

        this.misses++;
        this.flash = hitDecoy ? 0.22 : 0.12;

        this.onProgress({
            type: 'miss',
            misses: this.misses
        });

        if (this.misses >= 3) {
            this._die(false);
        }
    }

    _die(timeout = false) {
        if (!this.active) return;

        this.active = false;
        this.canvas.classList.add('hidden');

        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }

        this.onComplete({
            found: this.found,
            misses: this.misses,
            timeLeft: 0,
            death: true,
            timeout
        });
    }

    _checkWin() {
        if (this.found < this.targets.length) return;

        this.active = false;
        this.canvas.classList.add('hidden');

        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }

        this.onComplete({
            found: this.found,
            misses: this.misses,
            timeLeft: Math.max(0, this.timeLeft)
        });
    }

    _loop = (time) => {
        if (!this.active) return;

        if (!this.lastTime) this.lastTime = time;

        let dt = (time - this.lastTime) / 1000;
        this.lastTime = time;

        dt = Math.min(Math.max(dt, 0), 0.1);

        this.timeLeft -= dt;
        this.flash = Math.max(0, this.flash - dt);

        for (const target of this.targets) target.pulse += dt * 2;
        for (const decoy of this.decoys) decoy.pulse += dt * 2;

        if (this.timeLeft <= 0) {
            this._die(true);
            return;
        }

        this.render();
        this.rafId = requestAnimationFrame(this._loop);
    };

    _drawBackground(ctx, W, H) {
        if (!this.backgroundLoaded) {
            ctx.fillStyle = '#10151a';
            ctx.fillRect(0, 0, W, H);
            return;
        }


        const img = this.background;
        const rect = this._getBackgroundRect(W, H);

        ctx.drawImage(
            img,
            rect.x,
            rect.y,
            rect.width,
            rect.height
        );
    }

    render() {
        const ctx = this.ctx;
        const W = this.canvas.width;
        const H = this.canvas.height;
        const dpr = W / (this.canvas.getBoundingClientRect().width || 1);

        ctx.clearRect(0, 0, W, H);


        this._drawBackground(ctx, W, H);


        ctx.fillStyle = 'rgba(3, 7, 12, 0.42)';
        ctx.fillRect(0, 0, W, H);


        const vignette = ctx.createRadialGradient(
            W / 2, H / 2, Math.min(W, H) * 0.2,
            W / 2, H / 2, Math.max(W, H) * 0.75
        );

        vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vignette.addColorStop(1, 'rgba(0, 0, 0, 0.55)');

        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, W, H);


        if (this.flash > 0) {
            ctx.fillStyle = `rgba(150, 15, 25, ${this.flash})`;
            ctx.fillRect(0, 0, W, H);
        }


        for (const target of this.targets) {
            const radius = target.r * 0.9;

            if (!target.found) {
                ctx.fillStyle = 'rgba(220, 35, 48, 0.10)';
                ctx.beginPath();
                ctx.arc(target.x, target.y, radius, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = 'rgba(220, 35, 48, 0.10)';
                ctx.lineWidth = Math.max(1, dpr);
                ctx.stroke();
                continue;
            }

            const glow = ctx.createRadialGradient(
                target.x, target.y, 0,
                target.x, target.y, radius * 2
            );

            glow.addColorStop(0, 'rgba(220, 35, 48, 0.22)');
            glow.addColorStop(0.7, 'rgba(220, 35, 48, 0.08)');
            glow.addColorStop(1, 'rgba(220, 35, 48, 0)');

            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(target.x, target.y, radius * 2, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = 'rgba(235, 65, 75, 0.55)';
            ctx.lineWidth = Math.max(1, dpr);
            ctx.beginPath();
            ctx.arc(target.x, target.y, radius * 0.65, 0, Math.PI * 2);
            ctx.stroke();
        }


        ctx.fillStyle = 'rgba(5, 7, 12, 0.72)';
        ctx.fillRect(14 * dpr, 14 * dpr, 190 * dpr, 78 * dpr);

        ctx.fillStyle = '#f1e9e9';
        ctx.font = `bold ${15 * dpr}px Inter, sans-serif`;
        ctx.fillText(
            `Время: ${this.timeLeft.toFixed(1)}с`,
            26 * dpr,
            42 * dpr
        );

        ctx.fillStyle = '#d7dce2';
        ctx.font = `${13 * dpr}px Inter, sans-serif`;
        ctx.fillText(
            `Улики: ${this.found}/${this.targets.length}`,
            26 * dpr,
            65 * dpr
        );

        ctx.fillStyle = this.misses >= 2 ? '#ff5964' : '#b5b5bd';
        ctx.fillText(
            `Ошибки: ${this.misses}/3`,
            26 * dpr,
            84 * dpr
        );
    }
}
