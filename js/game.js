/**
 * 国旗消消乐 - 游戏逻辑
 * Flag Match Puzzle Game
 */

// ============ 游戏配置 ============
const CONFIG = {
    GRID_SIZE: 8,
    MIN_MATCH: 3,
    BASE_TARGET: 1000,
    TARGET_INCREMENT: 500,
    BASE_MOVES: 20,
    BASE_REWARD: 100,
    AD_DURATION: 5, // 广告时长（秒）
    AD_REWARD_MOVES: 5,
    AD_REWARD_COINS: 50,
};

// 国旗列表 (使用 emoji)
const FLAGS = [
    '🇨🇳', '🇺🇸', '🇯🇵', '🇬🇧', '🇫🇷', '🇩🇪', '🇮🇹', '🇪🇸',
    '🇰🇷', '🇧🇷', '🇦🇺', '🇨🇦', '🇷🇺', '🇲🇽', '🇮🇳', '🇳🇱',
    '🇨🇭', '🇦🇹', '🇸🇪', '🇳🇴', '🇩🇰', '🇫🇮', '🇵🇱', '🇹🇭'
];

// ============ 游戏状态 ============
const state = {
    grid: [],
    score: 0,
    moves: CONFIG.BASE_MOVES,
    level: 1,
    target: CONFIG.BASE_TARGET,
    coins: 500,
    gems: 10,
    selected: null,
    isAnimating: false,
    combo: 0,
    
    // 道具数量
    powerUps: {
        hammer: 3,
        bomb: 2,
        refresh: 1,
    },
    
    // 当前使用的道具
    activePowerUp: null,
};

// ============ DOM 元素 ============
const elements = {
    gridContainer: null,
    scoreDisplay: null,
    movesDisplay: null,
    levelDisplay: null,
    targetDisplay: null,
    coinsDisplay: null,
    gemsDisplay: null,
    modals: {},
};

// ============ 初始化 ============
function init() {
    // 缓存 DOM 元素
    elements.gridContainer = document.getElementById('grid-container');
    elements.scoreDisplay = document.getElementById('score-display');
    elements.movesDisplay = document.getElementById('moves-display');
    elements.levelDisplay = document.getElementById('level-display');
    elements.targetDisplay = document.getElementById('target-display');
    elements.coinsDisplay = document.getElementById('coins');
    elements.gemsDisplay = document.getElementById('gems');
    
    elements.modals = {
        start: document.getElementById('start-screen'),
        levelComplete: document.getElementById('level-complete'),
        gameOver: document.getElementById('game-over'),
        shop: document.getElementById('shop-modal'),
        ad: document.getElementById('ad-modal'),
    };
    
    // 绑定事件
    bindEvents();
    
    // 加载存档
    loadProgress();
    
    // 显示开始界面
    showModal('start');
}

function bindEvents() {
    // 开始按钮
    document.getElementById('start-btn').addEventListener('click', () => {
        hideModal('start');
        startGame();
    });
    
    // 商店按钮
    document.getElementById('shop-btn').addEventListener('click', () => showModal('shop'));
    document.getElementById('shop-btn-start').addEventListener('click', () => {
        hideModal('start');
        showModal('shop');
    });
    document.getElementById('close-shop').addEventListener('click', () => hideModal('shop'));
    
    // 道具按钮
    document.getElementById('hammer').addEventListener('click', () => activatePowerUp('hammer'));
    document.getElementById('bomb').addEventListener('click', () => activatePowerUp('bomb'));
    document.getElementById('refresh').addEventListener('click', () => activatePowerUp('refresh'));
    document.getElementById('add-moves').addEventListener('click', () => showAd('moves'));
    
    // 关卡完成
    document.getElementById('next-level-btn').addEventListener('click', nextLevel);
    document.getElementById('ad-double-btn').addEventListener('click', () => showAd('double'));
    
    // 游戏结束
    document.getElementById('retry-btn').addEventListener('click', () => {
        hideModal('game-over');
        resetLevel();
    });
    document.getElementById('ad-continue-btn').addEventListener('click', () => showAd('continue'));
    
    // 商店购买
    document.querySelectorAll('.buy-btn').forEach(btn => {
        btn.addEventListener('click', () => buyItem(btn.dataset.item, parseInt(btn.dataset.cost)));
    });
}

// ============ 游戏流程 ============
function startGame() {
    createGrid();
    updateDisplay();
}

function createGrid() {
    state.grid = [];
    elements.gridContainer.innerHTML = '';
    
    // 选择当前关卡使用的国旗（根据关卡增加数量）
    const flagCount = Math.min(6 + Math.floor(state.level / 3), FLAGS.length);
    const availableFlags = FLAGS.slice(0, flagCount);
    
    for (let row = 0; row < CONFIG.GRID_SIZE; row++) {
        state.grid[row] = [];
        for (let col = 0; col < CONFIG.GRID_SIZE; col++) {
            let flag;
            // 避免初始就有匹配
            do {
                flag = availableFlags[Math.floor(Math.random() * availableFlags.length)];
            } while (
                (col >= 2 && state.grid[row][col-1] === flag && state.grid[row][col-2] === flag) ||
                (row >= 2 && state.grid[row-1][col] === flag && state.grid[row-2][col] === flag)
            );
            
            state.grid[row][col] = flag;
        }
    }
    
    renderGrid();
}

function renderGrid() {
    elements.gridContainer.innerHTML = '';
    
    for (let row = 0; row < CONFIG.GRID_SIZE; row++) {
        for (let col = 0; col < CONFIG.GRID_SIZE; col++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.textContent = state.grid[row][col];
            cell.dataset.row = row;
            cell.dataset.col = col;
            
            cell.addEventListener('click', () => handleCellClick(row, col));
            cell.addEventListener('touchstart', (e) => {
                e.preventDefault();
                handleCellClick(row, col);
            });
            
            elements.gridContainer.appendChild(cell);
        }
    }
}

function handleCellClick(row, col) {
    if (state.isAnimating) return;
    
    // 使用道具模式
    if (state.activePowerUp) {
        usePowerUp(row, col);
        return;
    }
    
    // 正常选择模式
    const cell = getCell(row, col);
    
    if (!state.selected) {
        // 第一次选择
        state.selected = { row, col };
        cell.classList.add('selected');
    } else if (state.selected.row === row && state.selected.col === col) {
        // 取消选择
        cell.classList.remove('selected');
        state.selected = null;
    } else if (isAdjacent(state.selected, { row, col })) {
        // 交换
        swapCells(state.selected, { row, col });
    } else {
        // 选择新的
        getCell(state.selected.row, state.selected.col).classList.remove('selected');
        state.selected = { row, col };
        cell.classList.add('selected');
    }
}

function isAdjacent(pos1, pos2) {
    const rowDiff = Math.abs(pos1.row - pos2.row);
    const colDiff = Math.abs(pos1.col - pos2.col);
    return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
}

async function swapCells(pos1, pos2) {
    state.isAnimating = true;
    
    // 交换
    const temp = state.grid[pos1.row][pos1.col];
    state.grid[pos1.row][pos1.col] = state.grid[pos2.row][pos2.col];
    state.grid[pos2.row][pos2.col] = temp;
    
    // 清除选择状态
    getCell(pos1.row, pos1.col).classList.remove('selected');
    state.selected = null;
    
    renderGrid();
    
    // 检查匹配
    const matches = findMatches();
    
    if (matches.length > 0) {
        state.moves--;
        updateDisplay();
        state.combo = 0;
        await processMatches();
    } else {
        // 无效交换，换回来
        await delay(200);
        state.grid[pos2.row][pos2.col] = state.grid[pos1.row][pos1.col];
        state.grid[pos1.row][pos1.col] = temp;
        renderGrid();
        
        // 震动提示
        getCell(pos1.row, pos1.col).classList.add('shake');
        getCell(pos2.row, pos2.col).classList.add('shake');
        setTimeout(() => {
            getCell(pos1.row, pos1.col)?.classList.remove('shake');
            getCell(pos2.row, pos2.col)?.classList.remove('shake');
        }, 500);
    }
    
    state.isAnimating = false;
    
    // 检查游戏状态
    checkGameState();
}

// ============ 匹配逻辑 ============
function findMatches() {
    const matches = new Set();
    
    // 横向检查
    for (let row = 0; row < CONFIG.GRID_SIZE; row++) {
        for (let col = 0; col < CONFIG.GRID_SIZE - 2; col++) {
            const flag = state.grid[row][col];
            if (flag && flag === state.grid[row][col+1] && flag === state.grid[row][col+2]) {
                let end = col + 2;
                while (end < CONFIG.GRID_SIZE - 1 && state.grid[row][end+1] === flag) {
                    end++;
                }
                for (let c = col; c <= end; c++) {
                    matches.add(`${row},${c}`);
                }
            }
        }
    }
    
    // 纵向检查
    for (let col = 0; col < CONFIG.GRID_SIZE; col++) {
        for (let row = 0; row < CONFIG.GRID_SIZE - 2; row++) {
            const flag = state.grid[row][col];
            if (flag && flag === state.grid[row+1][col] && flag === state.grid[row+2][col]) {
                let end = row + 2;
                while (end < CONFIG.GRID_SIZE - 1 && state.grid[end+1][col] === flag) {
                    end++;
                }
                for (let r = row; r <= end; r++) {
                    matches.add(`${r},${col}`);
                }
            }
        }
    }
    
    return Array.from(matches).map(s => {
        const [r, c] = s.split(',').map(Number);
        return { row: r, col: c };
    });
}

async function processMatches() {
    let matches = findMatches();
    
    while (matches.length > 0) {
        state.combo++;
        
        // 显示连击
        if (state.combo > 1) {
            showCombo(state.combo);
        }
        
        // 计算分数 (连击加成)
        const baseScore = matches.length * 10;
        const comboBonus = Math.floor(baseScore * (state.combo - 1) * 0.5);
        const totalScore = baseScore + comboBonus;
        state.score += totalScore;
        
        // 显示分数
        const centerMatch = matches[Math.floor(matches.length / 2)];
        showScorePopup(centerMatch.row, centerMatch.col, totalScore);
        
        // 消除动画
        for (const pos of matches) {
            const cell = getCell(pos.row, pos.col);
            if (cell) cell.classList.add('matched');
            state.grid[pos.row][pos.col] = null;
        }
        
        await delay(400);
        
        // 下落填充
        await dropAndFill();
        
        updateDisplay();
        
        // 检查新的匹配
        matches = findMatches();
    }
}

async function dropAndFill() {
    // 下落
    for (let col = 0; col < CONFIG.GRID_SIZE; col++) {
        let emptyRow = CONFIG.GRID_SIZE - 1;
        
        for (let row = CONFIG.GRID_SIZE - 1; row >= 0; row--) {
            if (state.grid[row][col] !== null) {
                if (row !== emptyRow) {
                    state.grid[emptyRow][col] = state.grid[row][col];
                    state.grid[row][col] = null;
                }
                emptyRow--;
            }
        }
        
        // 填充新的
        const flagCount = Math.min(6 + Math.floor(state.level / 3), FLAGS.length);
        const availableFlags = FLAGS.slice(0, flagCount);
        
        for (let row = emptyRow; row >= 0; row--) {
            state.grid[row][col] = availableFlags[Math.floor(Math.random() * availableFlags.length)];
        }
    }
    
    renderGrid();
    
    // 添加下落动画
    document.querySelectorAll('.cell').forEach((cell, i) => {
        cell.style.animationDelay = `${(i % CONFIG.GRID_SIZE) * 20}ms`;
        cell.classList.add('falling');
    });
    
    await delay(300);
}

// ============ 道具系统 ============
function activatePowerUp(type) {
    if (state.activePowerUp === type) {
        state.activePowerUp = null;
        document.getElementById(type).classList.remove('glow');
        return;
    }
    
    if (state.powerUps[type] <= 0) {
        // 道具不足，提示购买
        showModal('shop');
        return;
    }
    
    state.activePowerUp = type;
    document.getElementById(type).classList.add('glow');
}

function usePowerUp(row, col) {
    if (!state.activePowerUp) return;
    
    const type = state.activePowerUp;
    
    if (state.powerUps[type] <= 0) {
        state.activePowerUp = null;
        document.getElementById(type).classList.remove('glow');
        showModal('shop');
        return;
    }
    
    state.powerUps[type]--;
    updatePowerUpDisplay();
    
    switch (type) {
        case 'hammer':
            // 锤子：消除单个
            useHammer(row, col);
            break;
        case 'bomb':
            // 炸弹：消除 3x3
            useBomb(row, col);
            break;
        case 'refresh':
            // 刷新：重置棋盘
            useRefresh();
            break;
    }
    
    state.activePowerUp = null;
    document.getElementById(type).classList.remove('glow');
    saveProgress();
}

async function useHammer(row, col) {
    state.isAnimating = true;
    
    const cell = getCell(row, col);
    if (cell) {
        cell.classList.add('matched');
        state.score += 20;
        state.grid[row][col] = null;
    }
    
    await delay(400);
    await dropAndFill();
    updateDisplay();
    
    state.isAnimating = false;
    checkGameState();
}

async function useBomb(row, col) {
    state.isAnimating = true;
    
    for (let r = row - 1; r <= row + 1; r++) {
        for (let c = col - 1; c <= col + 1; c++) {
            if (r >= 0 && r < CONFIG.GRID_SIZE && c >= 0 && c < CONFIG.GRID_SIZE) {
                const cell = getCell(r, c);
                if (cell) {
                    cell.classList.add('matched');
                    state.score += 15;
                    state.grid[r][c] = null;
                }
            }
        }
    }
    
    await delay(400);
    await dropAndFill();
    updateDisplay();
    
    state.isAnimating = false;
    checkGameState();
}

async function useRefresh() {
    state.isAnimating = true;
    
    // 淡出动画
    document.querySelectorAll('.cell').forEach(cell => {
        cell.style.opacity = '0';
    });
    
    await delay(300);
    
    createGrid();
    
    state.isAnimating = false;
}

// ============ 广告系统 ============
function showAd(type) {
    showModal('ad');
    
    let countdown = CONFIG.AD_DURATION;
    const countdownEl = document.getElementById('ad-countdown');
    
    const timer = setInterval(() => {
        countdown--;
        countdownEl.textContent = countdown;
        
        if (countdown <= 0) {
            clearInterval(timer);
            hideModal('ad');
            
            // 发放奖励
            switch (type) {
                case 'moves':
                    state.moves += CONFIG.AD_REWARD_MOVES;
                    break;
                case 'double':
                    const bonus = Math.floor(CONFIG.BASE_REWARD * state.level);
                    state.coins += bonus;
                    break;
                case 'continue':
                    state.moves += CONFIG.AD_REWARD_MOVES;
                    hideModal('game-over');
                    break;
            }
            
            updateDisplay();
            saveProgress();
        }
    }, 1000);
}

// ============ 商店系统 ============
function buyItem(item, cost) {
    if (state.coins < cost && item !== 'gems') {
        alert('金币不足！');
        return;
    }
    
    switch (item) {
        case 'hammer':
            state.coins -= cost;
            state.powerUps.hammer += 3;
            break;
        case 'bomb':
            state.coins -= cost;
            state.powerUps.bomb += 2;
            break;
        case 'refresh':
            state.coins -= cost;
            state.powerUps.refresh += 2;
            break;
        case 'gems':
            // 这里接入真实支付
            alert('💎 充值功能需要接入支付系统\n\n请联系开发者接入微信/支付宝支付');
            return;
    }
    
    updateDisplay();
    updatePowerUpDisplay();
    saveProgress();
}

// ============ 关卡系统 ============
function checkGameState() {
    if (state.score >= state.target) {
        // 关卡完成
        setTimeout(() => {
            showLevelComplete();
        }, 500);
    } else if (state.moves <= 0) {
        // 游戏结束
        setTimeout(() => {
            showGameOver();
        }, 500);
    }
}

function showLevelComplete() {
    // 计算星星
    const ratio = state.score / state.target;
    const stars = ratio >= 2 ? 3 : ratio >= 1.5 ? 2 : 1;
    
    // 计算奖励
    const baseReward = CONFIG.BASE_REWARD * state.level;
    
    document.getElementById('level-score').textContent = state.score;
    document.getElementById('level-coins').textContent = baseReward;
    
    // 显示星星
    for (let i = 1; i <= 3; i++) {
        const starEl = document.getElementById(`star${i}`);
        starEl.classList.remove('earned');
        if (i <= stars) {
            setTimeout(() => starEl.classList.add('earned'), i * 200);
        }
    }
    
    // 发放奖励
    state.coins += baseReward;
    
    showModal('levelComplete');
    saveProgress();
}

function showGameOver() {
    document.getElementById('final-score').textContent = state.score;
    showModal('gameOver');
}

function nextLevel() {
    hideModal('levelComplete');
    
    state.level++;
    state.target = CONFIG.BASE_TARGET + (state.level - 1) * CONFIG.TARGET_INCREMENT;
    state.moves = CONFIG.BASE_MOVES + Math.floor(state.level / 5) * 5; // 每5关+5步
    state.score = 0;
    
    updateDisplay();
    createGrid();
    saveProgress();
}

function resetLevel() {
    state.moves = CONFIG.BASE_MOVES + Math.floor(state.level / 5) * 5;
    state.score = 0;
    state.combo = 0;
    
    updateDisplay();
    createGrid();
}

// ============ UI 更新 ============
function updateDisplay() {
    elements.scoreDisplay.textContent = state.score;
    elements.movesDisplay.textContent = state.moves;
    elements.levelDisplay.textContent = state.level;
    elements.targetDisplay.textContent = state.target;
    elements.coinsDisplay.textContent = state.coins;
    elements.gemsDisplay.textContent = state.gems;
}

function updatePowerUpDisplay() {
    document.getElementById('hammer-count').textContent = state.powerUps.hammer;
    document.getElementById('bomb-count').textContent = state.powerUps.bomb;
    document.getElementById('refresh-count').textContent = state.powerUps.refresh;
}

function getCell(row, col) {
    return elements.gridContainer.querySelector(`[data-row="${row}"][data-col="${col}"]`);
}

function showModal(name) {
    elements.modals[name]?.classList.add('active');
}

function hideModal(name) {
    elements.modals[name]?.classList.remove('active');
}

function showCombo(count) {
    const comboEl = document.createElement('div');
    comboEl.className = 'combo-display';
    comboEl.textContent = `${count}x 连击！`;
    document.body.appendChild(comboEl);
    
    setTimeout(() => comboEl.remove(), 1000);
}

function showScorePopup(row, col, score) {
    const cell = getCell(row, col);
    if (!cell) return;
    
    const popup = document.createElement('div');
    popup.className = 'score-popup';
    popup.textContent = `+${score}`;
    
    const rect = cell.getBoundingClientRect();
    popup.style.left = rect.left + rect.width / 2 + 'px';
    popup.style.top = rect.top + 'px';
    
    document.body.appendChild(popup);
    setTimeout(() => popup.remove(), 1000);
}

// ============ 存档系统 ============
function saveProgress() {
    const data = {
        level: state.level,
        coins: state.coins,
        gems: state.gems,
        powerUps: state.powerUps,
    };
    localStorage.setItem('flagMatch_save', JSON.stringify(data));
}

function loadProgress() {
    const saved = localStorage.getItem('flagMatch_save');
    if (saved) {
        const data = JSON.parse(saved);
        state.level = data.level || 1;
        state.coins = data.coins || 500;
        state.gems = data.gems || 10;
        state.powerUps = data.powerUps || { hammer: 3, bomb: 2, refresh: 1 };
        state.target = CONFIG.BASE_TARGET + (state.level - 1) * CONFIG.TARGET_INCREMENT;
    }
    
    updateDisplay();
    updatePowerUpDisplay();
}

// ============ 工具函数 ============
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ============ 启动游戏 ============
document.addEventListener('DOMContentLoaded', init);

// 防止页面滚动
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
