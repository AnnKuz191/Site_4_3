// Game.js — движок новеллы «Хоукинс: последняя улика»
import { Player } from './Player.js';
import { Input } from './input.js';
import { Hunt } from './Hunt.js';
import { STORY } from './Story.js';
import { Progress, ALL_ENDINGS, ALL_CHARACTERS, GALLERY_ITEMS } from './Progress.js';

const SPRITE_URLS = {
    mike:   { normal: 'assets/Mike.PNG', dark: 'assets/Mike_in_dark.PNG', label: 'Майк' },
    eleven: { normal: 'assets/11.PNG',   dark: 'assets/11_in_dark.PNG',   label: 'Одиннадцать' },
    hopper: { normal: 'assets/Hopp.PNG', dark: 'assets/Hopp_in_dark.PNG', label: 'Хоппер' },
};

export class Game {
    constructor(ui) {
        this.ui = ui;
        this.input = new Input();
        this.player = new Player();
        this.progress = new Progress();
        this.hunt = new Hunt(ui.huntCanvas, (result) => this._onHuntComplete(result), (ev) => this._onHuntProgress(ev));

        this.node = null;
        this.stepIndex = 0;
        this.state = 'menu';
        this.typing = null;
        this.fullText = '';
        this.record = this._loadRecord();

        this.lightboxItems = [];
        this.lightboxIndex = 0;

        this.bgLayers = [ui.bgLayer1, ui.bgLayer2];
        this.activeBgIndex = 0;
        this.currentBgUrl = null;

        this.currentSprites = [];
        this.activeSpeakerId = null;

        this._bindUI();
        this._renderRecord();
        this._bindVisibility();
        this._bindKeyboardLoop();
        this._refreshMenuLocks();
    }

    _loadRecord() {
        try {
            const raw = localStorage.getItem('hawkins_novel_record');
            return raw ? JSON.parse(raw) : { bestEnding: null, maxAffection: 0, bestHunt: 0 };
        } catch { return { bestEnding: null, maxAffection: 0, bestHunt: 0 }; }
    }
    _saveRecord() {
        try { localStorage.setItem('hawkins_novel_record', JSON.stringify(this.record)); } catch {}
    }
    _renderRecord() {
        this.ui.record.textContent = this.record.bestEnding ? `${this.record.bestEnding} (${this.record.maxAffection})` : '—';
    }

    _refreshMenuLocks() {
        this.ui.btnContinue.disabled = !this.progress.canContinue();
        this.ui.btnGallery.disabled = false;
        
        const unlocked = this.progress.unlockedCharacters();
        this.ui.btnCharacters.disabled = unlocked.length === 0;
        this.ui.btnCharacters.textContent = unlocked.length === 0 ? 'Персонажи 🔒' : `Персонажи (${unlocked.length}/${ALL_CHARACTERS.length})`;
    }

    _bindUI() {
        this.ui.btnNew.addEventListener('click', () => this.startNew());
        this.ui.btnContinue.addEventListener('click', () => this.continueGame());
        this.ui.btnGallery.addEventListener('click', () => this.showGallery());
        this.ui.btnCharacters.addEventListener('click', () => this.showCharacters());
        this.ui.btnRecords.addEventListener('click', () => this.showRecords());

        this.ui.btnPause.addEventListener('click', () => this.pause());
        this.ui.btnRestart.addEventListener('click', () => this.restart());
        this.ui.btnMenu.addEventListener('click', () => this.toMenu());
        this.ui.btnResume.addEventListener('click', () => this.resume());
        this.ui.btnPauseMenu.addEventListener('click', () => this.toMenu());
        this.ui.touchNext.addEventListener('click', () => this.advance());

        this.ui.btnCloseGallery.addEventListener('click', () => this.ui.galleryOverlay.classList.add('hidden'));
        this.ui.btnCloseCharacters.addEventListener('click', () => this.ui.charactersOverlay.classList.add('hidden'));
        this.ui.btnCloseRecords.addEventListener('click', () => this.ui.recordsOverlay.classList.add('hidden'));

        this.ui.btnEndingMenu.addEventListener('click', () => { this.ui.endingOverlay.classList.add('hidden'); this.toMenu(); });
        this.ui.btnEndingRestart.addEventListener('click', () => { this.ui.endingOverlay.classList.add('hidden'); this.restart(); });
        this.ui.btnDeathMenu.addEventListener('click', () => { this.ui.deathOverlay.classList.add('hidden'); this.toMenu(); });
        this.ui.btnDeathRestart.addEventListener('click', () => { this.ui.deathOverlay.classList.add('hidden'); this.restart(); });

        this.ui.scene.addEventListener('click', (e) => {
            if (e.target.closest('.choices')) return;
            if (this.state !== 'playing') return;
            if (!this.ui.huntCanvas.classList.contains('hidden')) return;
            this.advance();
        });

        this.ui.btnLightboxClose.addEventListener('click', () => this.ui.lightboxOverlay.classList.add('hidden'));
        this.ui.btnLightboxPrev.addEventListener('click', () => this._lightboxNav(-1));
        this.ui.btnLightboxNext.addEventListener('click', () => this._lightboxNav(1));

        this.ui.btnLightboxShare.addEventListener('click', async () => {
            const item = this.lightboxItems[this.lightboxIndex];
            if (!item) return;
            const shareData = { title: 'Хоукинс: Последняя улика', text: `Смотри, какой арт: ${item.title}`, url: window.location.href };
            try {
                if (navigator.share) await navigator.share(shareData);
                else {
                    await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
                    this._showMarker('Ссылка скопирована!', 'info');
                }
            } catch (err) {}
        });

        window.addEventListener('keydown', (e) => {
            if (this.ui.lightboxOverlay.classList.contains('hidden')) return;
            if (e.key === 'ArrowLeft') this._lightboxNav(-1);
            if (e.key === 'ArrowRight') this._lightboxNav(1);
            if (e.key === 'Escape') this.ui.lightboxOverlay.classList.add('hidden');
        });
    }

    _lightboxNav(dir) {
        if (this.lightboxItems.length === 0) return;
        this.lightboxIndex = (this.lightboxIndex + dir + this.lightboxItems.length) % this.lightboxItems.length;
        this._updateLightbox();
    }

    _updateLightbox() {
        const item = this.lightboxItems[this.lightboxIndex];
        if (!item) return;
        this.ui.lightboxImg.src = item.img;
        this.ui.lightboxCaption.textContent = item.title;
        this.ui.btnLightboxDownload.href = item.img;
        this.ui.btnLightboxDownload.download = item.title + '.png';
    }

    _bindKeyboardLoop() {
        const tick = () => {
            if (this.state === 'playing') {
                if (this.input.consumeNext() && this.ui.huntCanvas.classList.contains('hidden')) this.advance();
                if (this.input.consumePause()) this.pause();
            }
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }

    _bindVisibility() {
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && this.state === 'playing') this.pause();
        });
    }

    startNew() {
        this.progress.resetAll();
        this.player.reset();
        this.progress.setStarted();
        this._showGame();
        this.state = 'playing';
        this.ui.status.textContent = 'Играем';
        this.ui.btnPause.disabled = false;
        this._updateHud();
        this._refreshMenuLocks();
        this._goTo('start');
    }

    continueGame() {
        if (!this.progress.canContinue()) return;
        this.player.reset();
        this._showGame();
        this.state = 'playing';
        this.ui.status.textContent = 'Играем';
        this.ui.btnPause.disabled = false;
        this._updateHud();
        this._goTo('start');
    }

    restart() {
        this._stopTyping();
        this.hunt.stop();
        this.player.reset();
        this.state = 'playing';
        this.ui.status.textContent = 'Играем';
        this.ui.btnPause.disabled = false;
        this._updateHud();
        this._goTo('start');
    }

    toMenu() {
        this._stopTyping();
        this.hunt.stop();
        this.state = 'menu';
        this.ui.menu.classList.add('active');
        this.ui.gameScreen.classList.remove('active');
        this.ui.pauseOverlay.classList.add('hidden');
        this.ui.endingOverlay.classList.add('hidden');
        this.ui.deathOverlay.classList.add('hidden');
        this.ui.lightboxOverlay.classList.add('hidden');
        this.ui.btnPause.disabled = true;
        this._renderRecord();
        this._refreshMenuLocks();
    }

    pause() {
        if (this.state !== 'playing') return;
        this.state = 'paused';
        this.ui.pauseOverlay.classList.remove('hidden');
        this.input.reset();
        if (this.hunt.active) {
            this.hunt.active = false;
            if (this.hunt.rafId) cancelAnimationFrame(this.hunt.rafId);
            this.hunt.rafId = null;
        }
    }

    resume() {
        if (this.state !== 'paused') return;
        this.state = 'playing';
        this.ui.pauseOverlay.classList.add('hidden');
        this.input.reset();
        if (this.hunt.timeLeft > 0 && this.hunt.found < this.hunt.targets.length && this.hunt.targets.some(t => !t.found)) {
            this.hunt.active = true;
            this.hunt.lastTime = 0;
            this.hunt._loop(performance.now());
        }
    }

    _showGame() {
        this.ui.menu.classList.remove('active');
        this.ui.gameScreen.classList.add('active');
    }

    _goTo(node) {
        if (!STORY[node]) return;
        this.node = node;
        this.stepIndex = 0;
        this._playStep();
    }

    _playStep() {
        const steps = STORY[this.node];
        if (!steps || this.stepIndex >= steps.length) { this._finishNode(); return; }
        const step = steps[this.stepIndex];

        if (step && step.conditional && step.jump) { this._goTo(step.conditional(this.player)); return; }
        if (step && step.seen) { this.progress.markSeen(step.seen); this._refreshMenuLocks(); }
        if (step && step.bg) { this._setBackground(step.bg); }
        if (step && step.sprite !== undefined) {
            this._setSprite(step.sprite);
            this.stepIndex++;
            this._playStep();
            return;
        }
        if (step && step.affection) {
            for (const [who, val] of Object.entries(step.affection)) {
                this.player.addAffection(who, val);
                this._updateHud();
                let name = who === 'eleven' ? 'Оди' : who === 'mike' ? 'Майка' : 'Хоппера';
                this._showMarker(`Доверие ${name} ${val > 0 ? 'повысилось' : 'понизилось'}`, val > 0 ? 'positive' : 'negative');
            }
            this.stepIndex++;
            this._playStep();
            return;
        }
        if (step && step.jump) { this._goTo(step.jump); return; }
        if (step && step.ending) { this._endGame(step.ending, step.title, step.shout); return; }
        if (step && step.choice) { this._showChoices(step.choice); return; }
        if (step && step.hunt) { this._startHunt(step.hunt); return; }
        if (typeof step === 'string') { this._say(step); return; }

        this.stepIndex++;
        this._playStep();
    }

    _setBackground(bgPath) {
        const newUrl = `assets/${bgPath}`;
        if (this.currentBgUrl === newUrl) return;
        this.currentBgUrl = newUrl;

        const nextIndex = 1 - this.activeBgIndex;
        const nextLayer = this.bgLayers[nextIndex];
        const currentLayer = this.bgLayers[this.activeBgIndex];

        nextLayer.style.backgroundImage = `url('${newUrl}')`;
        void nextLayer.offsetWidth;

        nextLayer.classList.add('active');
        currentLayer.classList.remove('active');
        this.activeBgIndex = nextIndex;
    }

    _startHunt(config) {
        this._stopTyping();
        this.ui.sprite.classList.add('hidden');
        this.ui.text.textContent = 'Найди все улики!';
        this.ui.speaker.textContent = 'Поиск';
        this.player.huntBest = 0;
        this.hunt.start(config);
        this._showMarker('Поиск улик начался', 'info');
    }

    _onHuntProgress(ev) {
        if (ev.type === 'found') this._showMarker(`Улика найдена (${ev.found}/${ev.total})`, 'positive');
        else if (ev.type === 'miss') this._showMarker(`Промах! (${ev.misses}/3)`, 'negative');
    }

    _onHuntComplete(result) {
        if (result.death) {
            this._showMarker(result.timeout ? 'Время вышло! Он нашел вас...' : 'Демогоргон настиг вас!', 'negative');
            this.ui.status.textContent = 'Поражение...';
            this.state = 'ended';
            this.progress.unlockEnding('death');
            this._refreshMenuLocks();
            this.ui.deathOverlay.classList.remove('hidden');
            return;
        }

        const bonus = Math.max(0, Math.round(result.timeLeft));
        this.player.addAffection('eleven', bonus);
        this.player.cluesFound = result.found;
        this._showMarker(`Вы нашли улики (+${bonus} доверия)`, 'positive');
        if (bonus > this.record.bestHunt) { this.record.bestHunt = bonus; this._saveRecord(); }
        
        if (result.misses > 0) {
            this.player.addAffection('eleven', -result.misses * 2);
            this._showMarker('Доверие Оди понизилось', 'negative');
        }
        
        this.ui.sprite.classList.remove('hidden');
        this._updateHud();
        this.stepIndex++;
        this._playStep();
    }

    _say(line) {
        const idx = line.indexOf(':');
        const speaker = idx > 0 ? line.slice(0, idx).trim() : '';
        const text = idx > 0 ? line.slice(idx + 1).trim() : line;
        this.ui.speaker.textContent = speaker;
        if (speaker) this._setActiveSpeaker(speaker);
        this.ui.choices.classList.add('hidden');
        this.ui.choices.innerHTML = '';
        this.player.linesRead++;
        this._typeText(text, () => { this.stepIndex++; });
    }

    _typeText(text, onDone) {
        this._stopTyping();
        this.fullText = text;
        this.ui.text.textContent = '';
        let i = 0;
        this.typing = setInterval(() => {
            this.ui.text.textContent += text[i++];
            if (i >= text.length) { this._stopTyping(); onDone(); }
        }, 22);
    }

    _stopTyping() { if (this.typing) { clearInterval(this.typing); this.typing = null; } }

    advance() {
        if (this.state !== 'playing') return;
        if (this.typing) {
            this._stopTyping();
            this.ui.text.textContent = this.fullText;
            this.stepIndex++;
            return;
        }
        if (!this.ui.choices.classList.contains('hidden')) return;
        this._playStep();
    }

    _showChoices(choices) {
        const box = this.ui.choices;
        box.innerHTML = '';
        box.classList.remove('hidden');
        for (const c of choices) {
            const b = document.createElement('button');
            b.textContent = c.text;
            b.addEventListener('click', (e) => {
                e.stopPropagation();
                box.classList.add('hidden');
                box.innerHTML = '';
                if (c.jump) this._goTo(c.jump);
                else if (c.ending) this._endGame(c.ending, c.title, c.shout);
            });
            box.appendChild(b);
        }
    }

    _finishNode() {
        this.state = 'ended';
        this.ui.status.textContent = 'Конец';
    }

    _endGame(kind, title, shout) {
        this._stopTyping();
        this.state = 'ended';
        this.player.ending = kind;
        this.ui.btnPause.disabled = true;

        this.progress.unlockEnding(kind);
        this._refreshMenuLocks();

        const total = this.player.totalAffection();
        if (kind === 'good' || total > this.record.maxAffection) {
            if (kind === 'good') this.record.bestEnding = title;
            if (total > this.record.maxAffection) this.record.maxAffection = total;
            this._saveRecord();
            this._renderRecord();
        }

        this.ui.endingTitle.textContent = title;
        this.ui.endingShout.textContent = shout || '';
        this.ui.endingOverlay.classList.remove('hidden');
        this.ui.endingOverlay.dataset.ending = kind;
    }

    _showMarker(text, type = 'positive') {
        const el = document.createElement('div');
        el.className = 'marker ' + (type === 'negative' ? 'negative' : type === 'info' ? 'info' : '');
        el.textContent = text;
        this.ui.markers.appendChild(el);
        setTimeout(() => el.remove(), 2700);
    }

    _setSprite(who) {
        this.currentSprites = Array.isArray(who) ? who : (who ? [who] : []);
        this.activeSpeakerId = this.currentSprites[0] || null;
        this._renderSprites();
    }

    _renderSprites() {
        const layer = this.ui.sprite;
        layer.innerHTML = '';
        const count = this.currentSprites.length;

        if (!count) {
            layer.classList.add('hidden');
            return;
        }

        layer.classList.remove('hidden');

        this.currentSprites.forEach((id, index) => {
            const config = SPRITE_URLS[id];
            if (!config) return;
            const active = id === this.activeSpeakerId;
            const img = document.createElement('img');
            img.className = 'character-sprite ' + (active ? 'is-active ' : '') + (count === 1 ? 'is-solo ' : index === 0 ? 'is-left ' : 'is-right ') + (id === 'hopper' ? 'is-hopper' : '');
            img.src = active ? config.normal : config.dark;
            img.alt = config.label;
            img.draggable = false;
            img.onerror = () => { img.style.display = 'none'; };
            layer.appendChild(img);
        });
    }

    _setActiveSpeaker(speaker) {
        const value = speaker.toLowerCase();
        const match = this.currentSprites.find(id => {
            const label = SPRITE_URLS[id]?.label.toLowerCase();
            return label && (value.includes(label) || (id === 'eleven' && (value.includes('оди') || value.includes('одиннадцать'))) || (id === 'hopper' && value.includes('хоппер')) || (id === 'mike' && value.includes('майк')));
        });
        if (match && match !== this.activeSpeakerId) {
            this.activeSpeakerId = match;
            this._renderSprites();
        }
    }

    _updateHud() {
        this.ui.affection.textContent = String(this.player.totalAffection());
        this.ui.clues.textContent = String(this.player.cluesFound);
    }

    showRecords() {
        this.ui.bestEnding.textContent = this.record.bestEnding || '—';
        this.ui.bestAffection.textContent = this.record.maxAffection || '—';
        this.ui.bestHunt.textContent = this.record.bestHunt || '—';
        this.ui.recordsOverlay.classList.remove('hidden');
    }

    showGallery() {
        const grid = this.ui.galleryGrid;
        grid.innerHTML = '';
        this.lightboxItems = GALLERY_ITEMS;

        GALLERY_ITEMS.forEach((item, index) => {
            const div = document.createElement('div');
            div.className = 'art';
            div.innerHTML = `<img src="${item.img}" alt="${item.title}" onerror="this.style.display='none';this.parentNode.innerHTML='<span>${item.title}</span>';"><span class="caption">${item.title}</span>`;
            div.addEventListener('click', () => { this.lightboxIndex = index; this._updateLightbox(); this.ui.lightboxOverlay.classList.remove('hidden'); });
            grid.appendChild(div);
        });
        this.ui.galleryOverlay.classList.remove('hidden');
    }

    showCharacters() {
        const grid = this.ui.charactersGrid;
        grid.innerHTML = '';
        this.lightboxItems = [];

        ALL_CHARACTERS.forEach(c => {
            const unlocked = this.progress.isSeen(c.unlockFlag);
            const div = document.createElement('div');
            div.className = 'char ' + (unlocked ? 'unlocked' : 'locked');
            const imgHtml = unlocked && c.img ? `<img src="${c.img}" style="width:100%; height:100%; object-fit:contain;" onerror="this.style.display='none';this.parentNode.innerHTML='${c.avatar}';">` : (unlocked ? c.avatar : '?');
            div.innerHTML = `<div class="avatar">${imgHtml}</div><div>${unlocked ? c.name : '???'}</div>`;
            if (unlocked) {
                const lbIndex = this.lightboxItems.length;
                this.lightboxItems.push({ img: c.img, title: c.name });
                div.addEventListener('click', () => { this.lightboxIndex = lbIndex; this._updateLightbox(); this.ui.lightboxOverlay.classList.remove('hidden'); });
            }
            grid.appendChild(div);
        });
        this.ui.charactersOverlay.classList.remove('hidden');
    }
}