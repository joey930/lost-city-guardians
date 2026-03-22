export function createInput(canvas) {
    const state = {
        keys: {},          // { 'w': true, 'a': true, ... }
        mouse: {
            x: 0, y: 0,
            clicked: false, rightClicked: false,
            justClicked: false, justRightClicked: false,
            down: false, rightDown: false,
        },
        wheel: 0,          // reset each frame
    };

    window.addEventListener('keydown', (e) => { state.keys[e.key.toLowerCase()] = true; });
    window.addEventListener('keyup', (e) => { state.keys[e.key.toLowerCase()] = false; });
    canvas.addEventListener('mousemove', (e) => { state.mouse.x = e.clientX; state.mouse.y = e.clientY; });
    canvas.addEventListener('mousedown', (e) => {
        if (e.button === 0) {
            state.mouse.clicked = true;
            state.mouse.justClicked = true;
            state.mouse.down = true;
        }
        if (e.button === 2) {
            state.mouse.rightClicked = true;
            state.mouse.justRightClicked = true;
            state.mouse.rightDown = true;
        }
    });
    canvas.addEventListener('mouseup', (e) => {
        if (e.button === 0) {
            state.mouse.clicked = false;
            state.mouse.down = false;
        }
        if (e.button === 2) {
            state.mouse.rightClicked = false;
            state.mouse.rightDown = false;
        }
    });
    canvas.addEventListener('wheel', (e) => { state.wheel = e.deltaY; e.preventDefault(); }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    return state;
}

export function resetFrameInput(input) {
    input.wheel = 0;
    input.mouse.justClicked = false;
    input.mouse.justRightClicked = false;
}
