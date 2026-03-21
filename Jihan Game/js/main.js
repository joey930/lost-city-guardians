import { CONFIG } from './config.js';

const app = new PIXI.Application();

async function init() {
    await app.init({
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: 0x2d5a1b,
        resizeTo: window,
        antialias: false,
    });
    document.getElementById('game-container').appendChild(app.canvas);

    // Placeholder text
    const text = new PIXI.Text({ text: 'Village Strategy — Boot OK', style: { fill: 0xffffff, fontSize: 24 } });
    text.x = window.innerWidth / 2 - text.width / 2;
    text.y = window.innerHeight / 2;
    app.stage.addChild(text);
}

init();
