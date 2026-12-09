// Player.js — состояние игрока
export class Player {
    constructor() { this.reset(); }

    reset() {
        this.affection = { eleven: 0, mike: 0, hopper: 0 }; 
        this.cluesFound = 0;
        this.huntBest = 0;
        this.linesRead = 0;
        this.ending = null;
    }

    addAffection(who, amount) {
        this.affection[who] = (this.affection[who] || 0) + amount;
    }

    totalAffection() {
        return this.affection.eleven + this.affection.mike + this.affection.hopper;
    }
}