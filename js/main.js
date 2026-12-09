// main.js — точка входа
import { Game } from './Game.js';

const ui = {
    menu: document.getElementById('menu'),
    gameScreen: document.getElementById('game-screen'),
    btnNew: document.getElementById('btn-new'),
    btnContinue: document.getElementById('btn-continue'),
    btnGallery: document.getElementById('btn-gallery'),
    btnCharacters: document.getElementById('btn-characters'),
    btnRecords: document.getElementById('btn-records'),

    affection: document.getElementById('affection'),
    clues: document.getElementById('clues'),
    record: document.getElementById('record'),
    status: document.getElementById('status'),
    scene: document.getElementById('scene'),
    bgLayer1: document.getElementById('bg-layer-1'),
    bgLayer2: document.getElementById('bg-layer-2'),

    sprite: document.getElementById('sprite'),
    speaker: document.getElementById('speaker'),
    text: document.getElementById('text'),
    choices: document.getElementById('choices'),
    markers: document.getElementById('markers'),
    huntCanvas: document.getElementById('hunt-canvas'),

    btnPause: document.getElementById('btn-pause'),
    btnRestart: document.getElementById('btn-restart'),
    btnMenu: document.getElementById('btn-menu'),
    touchNext: document.getElementById('touch-next'),

    endingOverlay: document.getElementById('ending-overlay'),
    endingBg: document.getElementById('ending-bg'),
    endingTitle: document.getElementById('ending-title'),
    endingShout: document.getElementById('ending-shout'),
    btnEndingMenu: document.getElementById('btn-ending-menu'),
    btnEndingRestart: document.getElementById('btn-ending-restart'),

    deathOverlay: document.getElementById('death-overlay'),
    btnDeathMenu: document.getElementById('btn-death-menu'),
    btnDeathRestart: document.getElementById('btn-death-restart'),

    pauseOverlay: document.getElementById('pause-overlay'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseMenu: document.getElementById('btn-pause-menu'),

    galleryOverlay: document.getElementById('gallery-overlay'),
    galleryGrid: document.getElementById('gallery-grid'),
    btnCloseGallery: document.getElementById('btn-close-gallery'),

    charactersOverlay: document.getElementById('characters-overlay'),
    charactersGrid: document.getElementById('characters-grid'),
    btnCloseCharacters: document.getElementById('btn-close-characters'),

    recordsOverlay: document.getElementById('records-overlay'),
    bestEnding: document.getElementById('best-ending'),
    bestAffection: document.getElementById('best-affection'),
    bestHunt: document.getElementById('best-hunt'),
    btnCloseRecords: document.getElementById('btn-close-records'),

    lightboxOverlay: document.getElementById('lightbox-overlay'),
    lightboxImg: document.getElementById('lightbox-img'),
    lightboxCaption: document.getElementById('lightbox-caption'),
    btnLightboxClose: document.getElementById('btn-lightbox-close'),
    btnLightboxPrev: document.getElementById('btn-lightbox-prev'),
    btnLightboxNext: document.getElementById('btn-lightbox-next'),
    btnLightboxDownload: document.getElementById('btn-lightbox-download'),
    btnLightboxShare: document.getElementById('btn-lightbox-share'),
};

new Game(ui);