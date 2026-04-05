function finishStage(isWin) {
    if (isWin) {
        const saved = parseInt(localStorage.getItem('gg_save_v13') || "0");
        if (Game.currentStage > saved) localStorage.setItem('gg_save_v13', Game.currentStage);
        alert("STAGE CLEAR!");
    } else {
        alert("BASE DESTROYED...");
    }
    UI.goStageSelect();
}

function renderStageButtons() {
    const container = document.getElementById('stage-container');
    container.innerHTML = '';
    const maxCleared = parseInt(localStorage.getItem('gg_save_v13') || "0");
    for(let i = 1; i <= 30; i++) {
        const btn = document.createElement('button');
        btn.className = 'stage-btn' + (i <= maxCleared ? ' cleared' : '');
        btn.innerText = i;
        btn.disabled = i > (maxCleared + 1);
        btn.onclick = () => Game.launch(i);
        container.appendChild(btn);
    }
}

function addXP(amount) {
    Game.xp += amount;
    if(Game.xp >= Game.nextXp) {
        Game.lv++; 
        Game.xp = 0; 
        Game.nextXp = Math.floor(Game.nextXp * 1.6);
        document.getElementById('upgrade-panel').classList.remove('hidden');
        if(typeof updateStatus === "function") updateStatus("レベルアップ！強化を選んでください");
    }
}

function applyUpgrade(type) {
    if(type === 'manaMax') Game.energyMax += 25;
    if(type === 'manaRegen') Game.energyRegen += 0.06;
    if(type === 'fortify') { Game.pMaxHP += 40; Game.pHP = Game.pMaxHP; }
    document.getElementById('upgrade-panel').classList.add('hidden');
    updateStatus("強化完了！戦闘再開");
}