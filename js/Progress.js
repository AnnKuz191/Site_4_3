// Progress.js — мета-прогресс: концовки, персонажи, галерея
const KEY = 'hawkins_progress_v1';

export const ALL_ENDINGS = [
    { id: 'good',    title: 'Рядом с Оди',       shout: 'Ты больше доверяешь подросткам' },
    { id: 'neutral', title: 'Помощник шерифа',   shout: 'Ты выбрал взрослых' },
    { id: 'bad',     title: 'Один против всех',  shout: 'Вы решили сбежать' },
    { id: 'death',   title: 'Съеден Демогоргоном', shout: 'Он почуял ваш страх' },
];

export const ALL_CHARACTERS = [
    { id: 'mike',    name: 'Майк Уилер', avatar: 'М',  img: 'assets/Mike.PNG', unlockFlag: 'mike_seen' },
    { id: 'eleven',  name: 'Оди (011)',  avatar: '011', img: 'assets/11.PNG',   unlockFlag: 'eleven_seen' },
    { id: 'hopper',  name: 'Джим Хоппер', avatar: 'Х', img: 'assets/Hopp.PNG', unlockFlag: 'hopper_seen' },
];

export const GALLERY_ITEMS = [
    { id: 'bg_hawkins', title: 'Хоукинс', img: 'assets/хоукинс.jfif' },
    { id: 'bg_forest', title: 'Лес', img: 'assets/лес.jfif' },
    { id: 'bg_search', title: 'Место поиска', img: 'assets/bg_forest_search_mood.png' },
    { id: 'bg_room', title: 'Комната Оди', img: 'assets/комната.jfif' },
    { id: 'bg_upside', title: 'Изнанка', img: 'assets/изнанка.jfif' },
    { id: 'bg_hopper', title: 'Хоппер', img: 'assets/хоппер.jfif' },
    { id: 'bg_demogorgon', title: 'Демогоргон', img: 'assets/bg_demogorgon.png' }
];

export class Progress {
    constructor() { this.data = this._load(); }

    _load() {
        try {
            const raw = localStorage.getItem(KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                return { endings: parsed.endings || [], seen: parsed.seen || {}, startedGame: !!parsed.startedGame, finishedGame: !!parsed.finishedGame };
            }
        } catch {}
        return { endings: [], seen: {}, startedGame: false, finishedGame: false };
    }

    _save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch {} }

    resetAll() {
        this.data = { endings: [], seen: {}, startedGame: false, finishedGame: false };
        try { localStorage.removeItem(KEY); } catch {}
    }

    unlockEnding(id) {
        if (!this.data.endings.includes(id)) {
            this.data.endings.push(id);
            this.data.finishedGame = true;
            this._save();
        }
    }
    hasEnding(id) { return this.data.endings.includes(id); }
    markSeen(flag) { if (!this.data.seen[flag]) { this.data.seen[flag] = true; this._save(); } }
    isSeen(flag) { return !!this.data.seen[flag]; }
    setStarted() { if (!this.data.startedGame) { this.data.startedGame = true; this._save(); } }
    canContinue() { return this.data.startedGame; }
    unlockedCharacters() { return ALL_CHARACTERS.filter(c => this.isSeen(c.unlockFlag)); }
}