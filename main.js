// Constants
const HEX_SIZE = 42;
const BOARD_RADIUS = 4; // 0 to 4 means 5 hexes per edge
const SVG_NS = "http://www.w3.org/2000/svg";

// Directions for axial coordinates: [dq, dr]
const DIRECTIONS = [
    [+1,  0], [+1, -1], [ 0, -1],
    [-1,  0], [-1, +1], [ 0, +1]
];

// Game State
let board = new Map(); // key: "q,r", value: { q, r, marble: null | 'black' | 'white' }
let currentPlayer = 'black';
let scores = { black: 14, white: 14 };
let selectedMarbles = []; // array of {q, r, marble}

function hexToPixel(q, r) {
    const x = HEX_SIZE * 3 / 2 * q;
    const y = HEX_SIZE * Math.sqrt(3) * (r + q / 2);
    return { x, y };
}

function initGame() {
    board.clear();
    currentPlayer = 'black';
    scores = { black: 14, white: 14 };
    selectedMarbles = [];
    updateUI();

    const gridGroup = document.getElementById('grid');
    gridGroup.innerHTML = '';
    
    for (let q = -BOARD_RADIUS; q <= BOARD_RADIUS; q++) {
        for (let r = -BOARD_RADIUS; r <= BOARD_RADIUS; r++) {
            if (Math.abs(q + r) <= BOARD_RADIUS) {
                board.set(`${q},${r}`, { q, r, marble: null });
                drawHex(q, r, gridGroup);
            }
        }
    }

    setupMarbles();
    renderMarbles();
}

function setupMarbles() {
    for (let r = 0; r <= 4; r++) setMarble(-4, r, 'black');
    for (let r = -1; r <= 4; r++) setMarble(-3, r, 'black');
    setMarble(-2, 0, 'black'); setMarble(-2, 1, 'black'); setMarble(-2, 2, 'black');

    for (let r = -4; r <= 0; r++) setMarble(4, r, 'white');
    for (let r = -4; r <= 1; r++) setMarble(3, r, 'white');
    setMarble(2, -2, 'white'); setMarble(2, -1, 'white'); setMarble(2, 0, 'white');
}

function setMarble(q, r, color) {
    const cell = board.get(`${q},${r}`);
    if (cell) cell.marble = color;
}

function drawHex(q, r, parent) {
    const { x, y } = hexToPixel(q, r);
    const hex = document.createElementNS(SVG_NS, "polygon");
    
    let points = "";
    for (let i = 0; i < 6; i++) {
        const angle_deg = 60 * i;
        const angle_rad = Math.PI / 180 * angle_deg;
        const px = x + HEX_SIZE * Math.cos(angle_rad);
        const py = y + HEX_SIZE * Math.sin(angle_rad);
        points += `${px},${py} `;
    }
    
    hex.setAttribute("points", points.trim());
    hex.setAttribute("class", "hex-cell");
    hex.dataset.q = q;
    hex.dataset.r = r;
    
    hex.addEventListener("click", () => handleHexClick(q, r));
    parent.appendChild(hex);
}

function getValidMovesForSingleMarble(m) {
    let validMoves = [];
    for (let dir of DIRECTIONS) {
        const dq = dir[0], dr = dir[1];
        
        let line = [];
        let currQ = m.q, currR = m.r;
        while(true) {
            let cell = board.get(`${currQ},${currR}`);
            if (cell && cell.marble === currentPlayer) {
                line.push(cell);
                currQ += dq;
                currR += dr;
            } else break;
        }
        
        if (line.length > 3) continue;
        
        let enemyMarbles = [];
        while(true) {
            let cell = board.get(`${currQ},${currR}`);
            if (cell && cell.marble && cell.marble !== currentPlayer) {
                enemyMarbles.push(cell);
                currQ += dq;
                currR += dr;
            } else break;
        }
        
        let destCell = board.get(`${currQ},${currR}`);
        
        if (enemyMarbles.length >= line.length) continue;
        if (destCell && destCell.marble === currentPlayer) continue;
        
        let allMarbles = [...line, ...enemyMarbles];
        if (!destCell && allMarbles[allMarbles.length - 1].marble === currentPlayer) continue;
        
        const frontMarble = line[line.length - 1];
        validMoves.push({ 
            type: 'inline', dq, dr, line, enemyMarbles, destCell, 
            targetHexes: [{q: frontMarble.q + dq, r: frontMarble.r + dr}] 
        });
    }
    return validMoves;
}

function getValidGroupMoves(group) {
    let validMoves = [];
    if (group.length === 0) return validMoves;
    
    for (let dir of DIRECTIONS) {
        const dq = dir[0], dr = dir[1];
        
        let isInLine = false;
        if (group.length > 1) {
            const uQ = group[1].q - group[0].q;
            const uR = group[1].r - group[0].r;
            if ((dq === uQ && dr === uR) || (dq === -uQ && dr === -uR)) {
                isInLine = true;
            }
        } else {
            isInLine = true;
        }
        
        if (!isInLine) {
            let canMove = true;
            let targetHexes = [];
            for (let m of group) {
                const dest = board.get(`${m.q + dq},${m.r + dr}`);
                if (!dest || dest.marble) {
                    canMove = false;
                    break;
                }
                targetHexes.push({q: m.q + dq, r: m.r + dr});
            }
            if (canMove) {
                validMoves.push({ type: 'broadside', dq, dr, targetHexes, line: group });
            }
        } else {
            let backMarble = null;
            for (let m of group) {
                if (!group.find(sm => sm.q === m.q - dq && sm.r === m.r - dr)) {
                    backMarble = m;
                    break;
                }
            }
            
            let line = [];
            let curr = backMarble;
            while (curr) {
                line.push(curr);
                curr = group.find(sm => sm.q === curr.q + dq && sm.r === curr.r + dr);
            }
            
            let frontMarble = line[line.length - 1];
            let currQ = frontMarble.q + dq, currR = frontMarble.r + dr;
            
            let enemyMarbles = [];
            while(true) {
                let cell = board.get(`${currQ},${currR}`);
                if (cell && cell.marble && cell.marble !== currentPlayer) {
                    enemyMarbles.push(cell);
                    currQ += dq; currR += dr;
                } else break;
            }
            
            let destCell = board.get(`${currQ},${currR}`);
            
            if (enemyMarbles.length >= line.length) continue;
            if (destCell && destCell.marble === currentPlayer) continue;
            
            let allMarbles = [...line, ...enemyMarbles];
            if (!destCell && allMarbles[allMarbles.length - 1].marble === currentPlayer) continue;
            
            validMoves.push({ 
                type: 'inline', dq, dr, line, enemyMarbles, destCell, 
                targetHexes: [{q: frontMarble.q + dq, r: frontMarble.r + dr}] 
            });
        }
    }
    return validMoves;
}

function renderMarbles() {
    const marblesGroup = document.getElementById('marbles');
    marblesGroup.innerHTML = '';
    
    board.forEach((cell, key) => {
        if (cell.marble) {
            const { x, y } = hexToPixel(cell.q, cell.r);
            const g = document.createElementNS(SVG_NS, "g");
            
            const isSelected = selectedMarbles.some(m => m.q === cell.q && m.r === cell.r);
            g.setAttribute("class", `marble ${isSelected ? 'selected' : ''}`);
            g.style.transform = `translate(${x}px, ${y}px)`;
            
            const outline = document.createElementNS(SVG_NS, "circle");
            outline.setAttribute("cx", 0);
            outline.setAttribute("cy", 0);
            outline.setAttribute("r", HEX_SIZE * 0.85);
            outline.setAttribute("class", "outline");
            outline.setAttribute("fill", "none");
            outline.setAttribute("stroke", isSelected ? "var(--selected-ring)" : "transparent");
            if (isSelected) outline.setAttribute("stroke-width", "6");
            g.appendChild(outline);
            
            const circle = document.createElementNS(SVG_NS, "circle");
            circle.setAttribute("cx", 0);
            circle.setAttribute("cy", 0);
            circle.setAttribute("r", HEX_SIZE * 0.75);
            circle.setAttribute("fill", cell.marble === 'black' ? 'var(--marble-black)' : 'var(--marble-white)');
            circle.setAttribute("stroke", "rgba(0,0,0,0.5)");
            circle.setAttribute("stroke-width", "2");
            
            const highlight = document.createElementNS(SVG_NS, "circle");
            highlight.setAttribute("cx", -HEX_SIZE*0.2);
            highlight.setAttribute("cy", -HEX_SIZE*0.2);
            highlight.setAttribute("r", HEX_SIZE * 0.3);
            highlight.setAttribute("fill", "rgba(255,255,255,0.2)");
            
            g.appendChild(circle);
            g.appendChild(highlight);
            
            g.addEventListener("click", (e) => {
                e.stopPropagation();
                handleMarbleClick(cell.q, cell.r);
            });
            marblesGroup.appendChild(g);
        }
    });
    
    if (selectedMarbles.length > 0) {
        let validMoves = selectedMarbles.length === 1 ? getValidMovesForSingleMarble(selectedMarbles[0]) : getValidGroupMoves(selectedMarbles);
        
        for (let move of validMoves) {
            for (let target of move.targetHexes) {
                const { x, y } = hexToPixel(target.q, target.r);
                const g = document.createElementNS(SVG_NS, "g");
                g.style.cursor = "pointer";
                g.style.transform = `translate(${x}px, ${y}px)`;
                
                const hint = document.createElementNS(SVG_NS, "circle");
                hint.setAttribute("cx", 0);
                hint.setAttribute("cy", 0);
                hint.setAttribute("r", HEX_SIZE * 0.4);
                hint.setAttribute("fill", "var(--selected-ring)");
                hint.setAttribute("opacity", "0.7");
                
                const inner = document.createElementNS(SVG_NS, "circle");
                inner.setAttribute("cx", 0);
                inner.setAttribute("cy", 0);
                inner.setAttribute("r", HEX_SIZE * 0.15);
                inner.setAttribute("fill", "#111");
                
                g.appendChild(hint);
                g.appendChild(inner);
                
                g.addEventListener("click", (e) => {
                    e.stopPropagation();
                    executeMove(move);
                });
                
                marblesGroup.appendChild(g);
            }
        }
    }
}

function executeMove(move) {
    if (move.type === 'broadside') {
        for (let m of move.line) {
            board.get(`${m.q},${m.r}`).marble = null;
        }
        for (let m of move.line) {
            board.get(`${m.q + move.dq},${m.r + move.dr}`).marble = currentPlayer;
        }
    } else if (move.type === 'inline') {
        let allMarbles = [...move.line, ...move.enemyMarbles];
        
        if (move.destCell) {
            move.destCell.marble = allMarbles[allMarbles.length - 1].marble;
        } else {
            const offColor = allMarbles[allMarbles.length - 1].marble;
            scores[offColor]--;
        }
        
        for (let i = allMarbles.length - 1; i > 0; i--) {
            allMarbles[i].marble = allMarbles[i - 1].marble;
        }
        allMarbles[0].marble = null;
    }
    
    selectedMarbles = [];
    currentPlayer = currentPlayer === 'black' ? 'white' : 'black';
    updateUI();
    renderMarbles();
    checkWinCondition();
}

function handleMarbleClick(q, r) {
    const cell = board.get(`${q},${r}`);
    if (cell.marble === currentPlayer) {
        toggleSelection(q, r);
    } else {
        selectedMarbles = [];
        renderMarbles();
    }
}

function handleHexClick(q, r) {
    selectedMarbles = [];
    renderMarbles();
}

function toggleSelection(q, r) {
    const cell = board.get(`${q},${r}`);
    
    const idx = selectedMarbles.findIndex(m => m.q === q && m.r === r);
    if (idx !== -1) {
        selectedMarbles = [];
        renderMarbles();
        return;
    }
    
    if (selectedMarbles.length === 0) {
        selectedMarbles.push(cell);
    } else if (selectedMarbles.length === 1) {
        const m1 = selectedMarbles[0];
        const dq = q - m1.q;
        const dr = r - m1.r;
        
        if (DIRECTIONS.some(d => d[0] === dq && d[1] === dr)) {
            selectedMarbles.push(cell);
        } else if (DIRECTIONS.some(d => d[0] === dq/2 && d[1] === dr/2)) {
            const midCell = board.get(`${m1.q + dq/2},${m1.r + dr/2}`);
            if (midCell && midCell.marble === currentPlayer) {
                selectedMarbles.push(midCell);
                selectedMarbles.push(cell);
            } else {
                selectedMarbles = [cell];
            }
        } else {
            selectedMarbles = [cell];
        }
    } else if (selectedMarbles.length === 2) {
        const m1 = selectedMarbles[0];
        const m2 = selectedMarbles[1];
        const axisQ = m2.q - m1.q;
        const axisR = m2.r - m1.r;
        
        const valid1 = { q: m1.q - axisQ, r: m1.r - axisR };
        const valid2 = { q: m2.q + axisQ, r: m2.r + axisR };
        
        if (q === valid1.q && r === valid1.r) {
            selectedMarbles.push(cell);
        } else if (q === valid2.q && r === valid2.r) {
            selectedMarbles.push(cell);
        } else {
            selectedMarbles = [cell];
        }
    } else {
        selectedMarbles = [cell];
    }
    
    selectedMarbles.sort((a, b) => {
        if (a.q !== b.q) return a.q - b.q;
        return a.r - b.r;
    });
    
    renderMarbles();
}

function updateUI() {
    document.getElementById('turn-indicator').textContent = `${currentPlayer.charAt(0).toUpperCase() + currentPlayer.slice(1)}'s Turn`;
    document.getElementById('turn-indicator').style.color = currentPlayer === 'black' ? '#aaa' : '#fff';
    document.getElementById('score-black').textContent = scores.black;
    document.getElementById('score-white').textContent = scores.white;
}

function checkWinCondition() {
    if (scores.black === 0) {
        document.getElementById('winner-text').textContent = "White Wins!";
        document.getElementById('game-over-modal').classList.remove('hidden');
    } else if (scores.white === 0) {
        document.getElementById('winner-text').textContent = "Black Wins!";
        document.getElementById('game-over-modal').classList.remove('hidden');
    }
}

document.getElementById('btn-reset').addEventListener('click', initGame);
document.getElementById('btn-play-again').addEventListener('click', () => {
    document.getElementById('game-over-modal').classList.add('hidden');
    initGame();
});

initGame();
