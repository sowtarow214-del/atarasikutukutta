function getStageConfig(n) {
    const w = window.innerWidth, h = window.innerHeight, c = h / 2;
    const enemyHP = 100 + (n - 1) * 30;
    let obstacles = [];
    
    if (n % 3 === 1) {
        obstacles.push({x: w*0.5, y: c-160, w: 50, h: 220, type: 'rock'});
        obstacles.push({x: w*0.5, y: c+160, w: 50, h: 220, type: 'rock'});
    } else if (n % 3 === 2) {
        obstacles.push({x: w*0.4, y: h*0.25, w: 40, h: 350, type: 'rock'});
        obstacles.push({x: w*0.6, y: h*0.75, w: 40, h: 350, type: 'rock'});
    } else {
        obstacles.push({x: w*0.5, y: c, w: 120, h: 120, type: 'rock'});
    }
    if (n > 10) obstacles.push({x: w*0.35, y: c, w: 30, h: 200, type: 'rock'});
    
    return { enemyHP, obstacles };
}