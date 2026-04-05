/**
 * ai_logic.js
 * 敵AIの挙動、召喚ロジック、図形認識、戦闘計算を担当
 */

// ユニットの召喚
function spawnUnit(game, side, type = 'normal') {
    const x = side === 'player' ? 60 : window.innerWidth - 60;
    const y = window.innerHeight / 2 + (Math.random() * 120 - 60);
    
    // ステージが進むほど敵が指数関数的に硬くなる (1.10倍)
    const stageDifficulty = Math.pow(1.10, game.currentStage - 1);
    
    let speed = 0.8, life = 20;
    if(type === 'tank') { speed = 0.4; life = 85; }
    if(type === 'fast') { speed = 1.6; life = 15; }
    
    if(side === 'enemy') {
        life *= stageDifficulty;
    } else {
        // プレイヤーのユニットはレベルに応じて強化
        life += (game.lv * 4);
    }
    
    game.units.push({
        x, y, side, type, life, 
        maxLife: life, 
        speed,
        baseSpeed: speed 
    });
}

// ゲームメインロジックの更新
function updateGameLogic(game) {
    // マナ回復
    game.energy = Math.min(game.energyMax, game.energy + game.energyRegen);
    
    // --- 難易度調整用AIロジック ---
    const pCount = game.units.filter(u => u.side === 'player').length;
    let spawnRate = 0.003 + (game.currentStage * 0.001);
    
    // 1. カウンター召喚: プレイヤーの数が多いと敵のやる気アップ
    if(pCount > 4) spawnRate *= 2.2; 

    // 2. 憤怒モード: 敵基地のHPが半分を切ると必死に防衛
    if(game.eHP < game.eMaxHP * 0.5) {
        spawnRate *= 1.5;
    }

    // 敵の自動召喚実行
    if(Math.random() < spawnRate) {
        const r = Math.random();
        let eType = 'normal';
        if(r > 0.8) eType = 'tank';
        else if(r > 0.5) eType = 'fast';
        spawnUnit(game, 'enemy', eType);
    }

    // 敵の臨時防壁 (クールタイムを短縮して難易度UP)
    game.enemyBuildTimer++;
    if(game.enemyBuildTimer > 350) {
        game.obstacles.push({ 
            x: window.innerWidth * (0.6 + Math.random() * 0.2), 
            y: Math.random() * window.innerHeight, 
            w: 30, h: 150, 
            life: 100 * Math.pow(1.05, game.currentStage), 
            type: 'temp', timer: 600 
        });
        game.enemyBuildTimer = 0;
    }

    // 各ユニットの行動ループ
    for(let i = game.units.length - 1; i >= 0; i--) {
        let u = game.units[i];
        let target = null;
        let minDist = 400;
        
        // 最も近い敵を探索
        game.units.forEach(u2 => {
            if(u2.side !== u.side) {
                let d = Math.hypot(u.x - u2.x, u.y - u2.y);
                if(d < minDist) { minDist = d; target = u2; }
            }
        });

        // 移動目標（敵がいなければ相手の基地へ）
        let tx = target ? target.x : (u.side === 'player' ? window.innerWidth : 0);
        let ty = target ? target.y : window.innerHeight / 2;
        let angle = Math.atan2(ty - u.y, tx - u.x);
        
        // 【難易度UP】デバフ効果：敵に接近されると鈍足化
        let moveSpeed = u.speed;
        if(u.side === 'player' && minDist < 60) moveSpeed *= 0.5;

        let vx = Math.cos(angle) * moveSpeed;
        let vy = Math.sin(angle) * moveSpeed;

        // 障害物衝突判定
        let hit = false;
        game.obstacles.forEach(o => {
            if(u.x + vx > o.x - o.w/2 && u.x + vx < o.x + o.w/2 && u.y + vy > o.y - o.h/2 && u.y + vy < o.y + o.h/2) {
                hit = true; 
                if(u.side === 'player' && o.type === 'temp') o.life -= 0.4; // プレイヤーは壁を殴って壊せる
            }
        });

        if(!hit) {
            u.x += vx; u.y += vy;
        } else {
            // 回避行動
            u.y += (u.y < window.innerHeight / 2 ? -2.5 : 2.5);
        }

        // 戦闘計算
        game.units.forEach(u2 => {
            if(u.side !== u2.side && Math.hypot(u.x - u2.x, u.y - u2.y) < 25) {
                // ダメージを少し強化
                u.life -= 0.5;
                u2.life -= 0.5;
            }
        });

        // 死亡判定とXP付与
        if(u.life <= 0) { 
            if(u.side === 'enemy') {
                if(typeof addXP === 'function') addXP(22); 
            }
            game.units.splice(i, 1); 
            continue; 
        }

        // 基地攻撃（難易度UP：敵の基地攻撃力を0.5→1.0に強化）
        if(u.side === 'player' && u.x > window.innerWidth - 50) {
            game.eHP -= 0.6; u.life -= 3;
        }
        if(u.side === 'enemy' && u.x < 50) {
            game.pHP -= (1.0 + game.currentStage * 0.15); 
            u.life -= 3;
        }
    }

    // 期限切れ障害物の削除
    for(let i = game.obstacles.length - 1; i >= 0; i--) {
        let o = game.obstacles[i];
        if(o.type === 'temp') {
            o.timer--;
            if(o.timer <= 0 || o.life <= 0) game.obstacles.splice(i, 1);
        }
    }
}

// 【重要】図形認識ロジック（遊びを増やして認識率向上）
function identifySpell(path) {
    if (path.length < 5) return null;

    const xL = path.map(p => p.x);
    const yL = path.map(p => p.y);
    const minX = Math.min(...xL), maxX = Math.max(...xL);
    const minY = Math.min(...yL), maxY = Math.max(...yL);
    const w = maxX - minX;
    const h = maxY - minY;

    const start = path[0];
    const end = path[path.length - 1];
    const dist = Math.hypot(end.x - start.x, end.y - start.y);

    // 1. 円 (○) -> 始点と終点が近く、縦横サイズが一定以上
    if (dist < 100 && w > 40 && h > 40) return 'CIRCLE';

    // 2. 横線 (ー) -> 横に長く、縦が短い
    if (w > 80 && h < w * 0.5) return 'H-LINE';

    // 3. 縦線・V字 (｜, Λ) -> 縦に長く、横が比較的短い
    if (h > 80 && w < h * 0.8) return 'V-LINE';

    // 4. 三角形 (△) -> 汎用的な図形として
    if (w > 50 && h > 50) return 'TRIANGLE';

    return null;
}