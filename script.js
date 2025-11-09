// --- ゲームのグローバル変数 ---
let currentPhase = 0;
let finalIntelligence = 0;
let finalTrust = 0;
let finalAchievement = 50; // 初期値

// --- フェイズ管理関数 ---
function goToPhase(phaseNum) {
    // 現在のフェイズを非表示にし、次のフェイズを表示
    document.querySelectorAll('.phase').forEach(el => el.classList.remove('active'));
    currentPhase = phaseNum;
    if (phaseNum === 1) {
        document.getElementById('phase1').classList.add('active');
        startPhase1();
    } else if (phaseNum === 2) {
        document.getElementById('phase2').classList.add('active');
        startPhase2();
    } else if (phaseNum === 3) {
        document.getElementById('phase3').classList.add('active');
        startPhase3();
    } else if (phaseNum === 4) {
        document.getElementById('final-result').classList.add('active');
        calculateFinalResult();
    }
}

// --- スタートボタンのイベントリスナー ---
document.getElementById('start-button').onclick = () => goToPhase(1);


// ===================================
// フェイズ1：知性（連打）
// ===================================
let intelligenceScore = 0;
let p1TimerInterval;
let p1TimeLeft = 15;

function startPhase1() {
    intelligenceScore = 0;
    p1TimeLeft = 15;
    document.getElementById('intelligence-score').textContent = intelligenceScore;
    document.getElementById('p1-timer').textContent = p1TimeLeft;

    // タイマー開始
    p1TimerInterval = setInterval(() => {
        p1TimeLeft--;
        document.getElementById('p1-timer').textContent = p1TimeLeft;
        if (p1TimeLeft <= 0) {
            clearInterval(p1TimerInterval);
            finalIntelligence = Math.min(intelligenceScore, 100);
            goToPhase(2);
        }
    }, 1000);
}

document.getElementById('tap-button').onclick = function() {
    if (p1TimeLeft > 0) {
        intelligenceScore++;
        document.getElementById('intelligence-score').textContent = intelligenceScore;
        // メーターの更新 (最大100として表示)
        const meterWidth = Math.min(intelligenceScore, 100); 
        document.getElementById('intelligence-meter').style.width = `${meterWidth}%`;
    }
};


// ===================================
// フェイズ2：人望（ゲージ合わせ）
// ===================================
let trustTotalScore = 0;
let currentAttempt = 0;
const MAX_ATTEMPT = 3;
let gaugeAnimation;
let gaugePosition = 0; // 0% to 100%
let gaugeDirection = 1; // 1:右, -1:左

function startPhase2() {
    // 初回のみ初期化（currentAttemptが0の時のみ）
    if (currentAttempt === 0) {
        trustTotalScore = 0;
        document.getElementById('trust-current-score').textContent = trustTotalScore;
    }
    
    document.getElementById('p2-attempt').textContent = MAX_ATTEMPT - currentAttempt;
    document.getElementById('stop-button').disabled = false;
    
    // 知性に比例した速度（知性が高いほど、速度が速い）
    const BASE_SPEED = 2; // 基本速度
    const SPEED_MULTIPLIER = finalIntelligence / 100; // 0から1の倍率
    const speed = BASE_SPEED + SPEED_MULTIPLIER * 5; // 知性100で7の速度

    // ゲージのアニメーション開始
    gaugeAnimation = setInterval(() => {
        gaugePosition += gaugeDirection * speed;
        
        if (gaugePosition >= 95) { // 端に到達したら反転
            gaugeDirection = -1;
            gaugePosition = 95;
        } else if (gaugePosition <= 0) {
            gaugeDirection = 1;
            gaugePosition = 0;
        }
        document.getElementById('moving-bar').style.left = `${gaugePosition}%`;
    }, 33); // 約30fps
}

document.getElementById('stop-button').onclick = function() {
    if (currentAttempt < MAX_ATTEMPT) {
        clearInterval(gaugeAnimation); // ゲージを停止

        // ゴールデンエリア (45%〜55%) 判定
        if (gaugePosition >= 45 && gaugePosition <= 55) {
            let score = 30; // 成功時の得点
            trustTotalScore += score;
            document.getElementById('trust-gauge-container').style.borderColor = 'green';
        } else {
            trustTotalScore += 5; // 失敗でもわずかに加点
            document.getElementById('trust-gauge-container').style.borderColor = 'red';
        }

        document.getElementById('trust-current-score').textContent = trustTotalScore;
        currentAttempt++;
        document.getElementById('p2-attempt').textContent = MAX_ATTEMPT - currentAttempt;

        if (currentAttempt < MAX_ATTEMPT) {
            setTimeout(() => {
                document.getElementById('trust-gauge-container').style.borderColor = 'initial';
                startPhase2(); // 次の試行を開始
            }, 1000);
        } else {
            document.getElementById('stop-button').disabled = true;
            finalTrust = Math.min(trustTotalScore, 100);
            setTimeout(() => goToPhase(3), 1000);
        }
    }
};


// ===================================
// フェイズ3：実績（横スクロール）
// ===================================
let p3GameLoop;
let p3TimeLeft = 30;
let playerY = 0; // プレイヤーのY座標 (0:地面)
let isJumping = false;
const JUMP_HEIGHT = 80; // 最大ジャンプ高
const GRAVITY = 3; // 重力をさらに弱くする（5→3）
let verticalVelocity = 0;

// 障害物とアイテムの管理
let obstacles = [];
let items = [];
let lastSpawnTime = 0;
const SPAWN_INTERVAL = 1500; // 1.5秒間隔で生成（短縮）
const MOVE_SPEED = 5; // 移動速度を上げる（3→5）
const PLAYER_WIDTH = 40;
const PLAYER_HEIGHT = 40;
// 当たり判定用のサイズ（実際のサイズより小さく）
const COLLISION_WIDTH = 30;
const COLLISION_HEIGHT = 30;

function startPhase3() {
    finalAchievement = 50;
    p3TimeLeft = 30;
    obstacles = [];
    items = [];
    lastSpawnTime = Date.now();
    playerY = 0; // プレイヤー位置をリセット
    isJumping = false;
    verticalVelocity = 0;
    document.getElementById('p3-timer').textContent = p3TimeLeft;
    document.getElementById('achievement-score').textContent = finalAchievement;
    
    // プレイヤーを初期位置に戻す
    document.getElementById('player').style.bottom = '0px';
    
    // タイマー開始
    const p3TimerInterval = setInterval(() => {
        p3TimeLeft--;
        document.getElementById('p3-timer').textContent = p3TimeLeft;
        if (p3TimeLeft <= 0) {
            clearInterval(p3TimerInterval);
            clearInterval(p3GameLoop);
            cleanupPhase3();
            showEndAnimation(); // アニメーション表示
        }
    }, 1000);

    p3GameLoop = setInterval(updatePhase3Game, 33); // 約30fps
}

// プレイヤーのジャンプ処理
document.getElementById('jump-button').onclick = function() {
    if (!isJumping) {
        isJumping = true;
        verticalVelocity = 30; // 初期上昇速度を下げる（45→30）
    }
};

function spawnObstacleOrItem() {
    const gameArea = document.getElementById('p3-game-area');
    const now = Date.now();
    
    if (now - lastSpawnTime > SPAWN_INTERVAL) {
        const isObstacle = Math.random() < 0.6; // 60%の確率で障害物
        
        if (isObstacle) {
            // 障害物を生成（高さを少し低くしてジャンプで回避しやすく）
            const obstacle = document.createElement('div');
            obstacle.style.position = 'absolute';
            obstacle.style.width = '30px';
            obstacle.style.height = '25px'; // 30px → 25px
            obstacle.style.backgroundColor = 'red';
            obstacle.style.right = '0px';
            obstacle.style.bottom = '5px'; // 地面から少し上に配置
            obstacle.style.borderRadius = '5px';
            gameArea.appendChild(obstacle);
            
            obstacles.push({
                element: obstacle,
                x: gameArea.offsetWidth,
                y: 5,
                width: 30,
                height: 25
            });
        } else {
            // アイテムを生成
            const item = document.createElement('div');
            item.style.position = 'absolute';
            item.style.width = '25px';
            item.style.height = '25px';
            item.style.backgroundColor = 'gold';
            item.style.right = '0px';
            // 地上または空中にランダム配置（より高い位置も追加）
            const positions = ['5px', '40px', '75px'];
            const randomPosition = positions[Math.floor(Math.random() * positions.length)];
            item.style.bottom = randomPosition;
            item.style.borderRadius = '50%';
            item.style.border = '2px solid orange';
            gameArea.appendChild(item);
            
            const itemY = parseInt(randomPosition);
            items.push({
                element: item,
                x: gameArea.offsetWidth,
                y: itemY,
                width: 25,
                height: 25
            });
        }
        
        lastSpawnTime = now;
    }
}

function updateObstaclesAndItems() {
    // 障害物の更新
    obstacles = obstacles.filter(obstacle => {
        obstacle.x -= MOVE_SPEED;
        obstacle.element.style.right = `${obstacle.element.parentElement.offsetWidth - obstacle.x}px`;
        
        // 画面外に出たら削除
        if (obstacle.x < -obstacle.width) {
            obstacle.element.remove();
            return false;
        }
        return true;
    });
    
    // アイテムの更新
    items = items.filter(item => {
        item.x -= MOVE_SPEED;
        item.element.style.right = `${item.element.parentElement.offsetWidth - item.x}px`;
        
        // 画面外に出たら削除
        if (item.x < -item.width) {
            item.element.remove();
            return false;
        }
        return true;
    });
}

function checkCollisions() {
    const gameArea = document.getElementById('p3-game-area');
    // プレイヤーの当たり判定を中央寄せで小さくする
    const playerLeft = 50 + (PLAYER_WIDTH - COLLISION_WIDTH) / 2;
    const playerRight = playerLeft + COLLISION_WIDTH;
    const playerBottom = playerY + (PLAYER_HEIGHT - COLLISION_HEIGHT) / 2;
    const playerTop = playerBottom + COLLISION_HEIGHT;
    
    // 障害物との衝突判定
    obstacles = obstacles.filter(obstacle => {
        const obstacleLeft = gameArea.offsetWidth - parseInt(obstacle.element.style.right);
        const obstacleRight = obstacleLeft + obstacle.width;
        const obstacleBottom = parseInt(obstacle.element.style.bottom);
        const obstacleTop = obstacleBottom + obstacle.height;
        
        // 障害物の当たり判定も少し小さくする
        const collisionMargin = 3;
        if (obstacleLeft + collisionMargin < playerRight && 
            obstacleRight - collisionMargin > playerLeft &&
            obstacleBottom + collisionMargin < playerTop && 
            obstacleTop - collisionMargin > playerBottom) {
            // 衝突発生
            finalAchievement = Math.max(0, finalAchievement - 10);
            document.getElementById('achievement-score').textContent = finalAchievement;
            obstacle.element.remove();
            
            // 衝突エフェクト
            showCollisionEffect('damage');
            return false;
        }
        return true;
    });
    
    // アイテムとの衝突判定（アイテムの当たり判定を拡大）
    items = items.filter(item => {
        const itemLeft = gameArea.offsetWidth - parseInt(item.element.style.right);
        const itemRight = itemLeft + item.width;
        const itemBottom = parseInt(item.element.style.bottom);
        const itemTop = itemBottom + item.height;
        
        // アイテムの当たり判定を拡大（マージンを負の値にして範囲を広げる）
        const itemCollisionMargin = -8;
        if (itemLeft + itemCollisionMargin < playerRight && 
            itemRight - itemCollisionMargin > playerLeft &&
            itemBottom + itemCollisionMargin < playerTop && 
            itemTop - itemCollisionMargin > playerBottom) {
            // アイテム取得
            finalAchievement = Math.min(100, finalAchievement + 5);
            document.getElementById('achievement-score').textContent = finalAchievement;
            item.element.remove();
            
            // 取得エフェクト
            showCollisionEffect('item');
            return false;
        }
        return true;
    });
}

function showCollisionEffect(type) {
    const gameArea = document.getElementById('p3-game-area');
    const effect = document.createElement('div');
    effect.style.position = 'absolute';
    effect.style.left = '50px';
    effect.style.bottom = `${playerY + 20}px`;
    effect.style.fontSize = '20px';
    effect.style.fontWeight = 'bold';
    effect.style.pointerEvents = 'none';
    effect.style.zIndex = '100';
    
    if (type === 'damage') {
        effect.textContent = '-10';
        effect.style.color = 'red';
    } else {
        effect.textContent = '+5';
        effect.style.color = 'gold';
    }
    
    gameArea.appendChild(effect);
    
    // エフェクトを上に移動させながらフェードアウト
    let opacity = 1;
    let bottom = playerY + 20;
    const effectInterval = setInterval(() => {
        opacity -= 0.05;
        bottom += 2;
        effect.style.opacity = opacity;
        effect.style.bottom = `${bottom}px`;
        
        if (opacity <= 0) {
            clearInterval(effectInterval);
            effect.remove();
        }
    }, 50);
}

function cleanupPhase3() {
    // すべての障害物とアイテムを削除
    obstacles.forEach(obstacle => obstacle.element.remove());
    items.forEach(item => item.element.remove());
    obstacles = [];
    items = [];
}

function updatePhase3Game() {
    // プレイヤーの重力処理
    if (isJumping) {
        playerY += verticalVelocity;
        verticalVelocity -= GRAVITY;
        
        if (playerY <= 0) {
            playerY = 0;
            isJumping = false;
            verticalVelocity = 0;
        }
        document.getElementById('player').style.bottom = `${playerY}px`;
    }
    
    // 障害物とアイテムの生成
    spawnObstacleOrItem();
    
    // 障害物とアイテムの移動
    updateObstaclesAndItems();
    
    // 衝突判定
    checkCollisions();
}

function showEndAnimation() {
    // ゲームエリア内のUIを非表示
    document.getElementById('p3-timer').style.visibility = 'hidden';
    document.getElementById('achievement-score').style.visibility = 'hidden';
    document.querySelector('#phase3 p:nth-of-type(1)').style.visibility = 'hidden';
    document.querySelector('#phase3 p:nth-of-type(2)').style.visibility = 'hidden';
    document.getElementById('jump-button').style.visibility = 'hidden';
    
    // アニメーション用プレイヤーを作成
    const gameArea = document.getElementById('p3-game-area');
    const animationPlayer = document.createElement('div');
    animationPlayer.id = 'animation-player';
    animationPlayer.style.width = '40px';
    animationPlayer.style.height = '40px';
    animationPlayer.style.backgroundColor = '#4CAF50';
    animationPlayer.style.position = 'absolute';
    animationPlayer.style.left = '-50px'; // 画面外からスタート
    animationPlayer.style.bottom = '0px';
    animationPlayer.style.borderRadius = '5px';
    animationPlayer.style.zIndex = '20';
    animationPlayer.style.transition = 'left 1.5s ease-in-out';
    
    gameArea.appendChild(animationPlayer);
    
    // 既存のプレイヤーを非表示
    document.getElementById('player').style.visibility = 'hidden';
    
    // アニメーション開始：左から中央へ移動
    setTimeout(() => {
        const centerX = (gameArea.offsetWidth - 40) / 2;
        animationPlayer.style.left = `${centerX}px`;
    }, 100);
    
    // 中央到達後にジャンプアニメーション
    setTimeout(() => {
        jumpAnimation(animationPlayer);
    }, 1600);
    
    // 最終結果画面への遷移
    setTimeout(() => {
        goToPhase(4);
    }, 3500);
}

function jumpAnimation(player) {
    let jumpY = 0;
    let jumpVelocity = 50; // 高いジャンプ
    const jumpGravity = 4;
    
    const jumpInterval = setInterval(() => {
        jumpY += jumpVelocity;
        jumpVelocity -= jumpGravity;
        
        if (jumpY <= 0) {
            jumpY = 0;
            clearInterval(jumpInterval);
            
            // ジャンプ完了後の着地エフェクト
            showLandingEffect(player);
        }
        
        player.style.bottom = `${jumpY}px`;
    }, 33);
}

function showLandingEffect(player) {
    // 着地時の小さな震えエフェクト
    let shakeCount = 0;
    const shakeInterval = setInterval(() => {
        if (shakeCount % 2 === 0) {
            player.style.transform = 'translateX(2px)';
        } else {
            player.style.transform = 'translateX(-2px)';
        }
        shakeCount++;
        
        if (shakeCount >= 6) {
            clearInterval(shakeInterval);
            player.style.transform = 'translateX(0)';
            
            // 成功の星エフェクト
            showStarEffect(player);
        }
    }, 100);
}

function showStarEffect(player) {
    const gameArea = document.getElementById('p3-game-area');
    
    // 星エフェクトを複数作成
    for (let i = 0; i < 5; i++) {
        setTimeout(() => {
            const star = document.createElement('div');
            star.style.position = 'absolute';
            star.style.left = player.style.left;
            star.style.bottom = '50px';
            star.style.fontSize = '30px';
            star.style.color = 'gold';
            star.style.textShadow = '2px 2px 4px rgba(0,0,0,0.5)';
            star.style.pointerEvents = 'none';
            star.style.zIndex = '25';
            star.textContent = '⭐';
            
            gameArea.appendChild(star);
            
            // 星を上に飛ばす
            let starY = 50;
            let starOpacity = 1;
            const starInterval = setInterval(() => {
                starY += 3;
                starOpacity -= 0.05;
                star.style.bottom = `${starY}px`;
                star.style.opacity = starOpacity;
                
                if (starOpacity <= 0) {
                    clearInterval(starInterval);
                    star.remove();
                }
            }, 50);
        }, i * 200);
    }
}

// ===================================
// 最終判定
// ===================================
function calculateFinalResult() {
    // UIを元に戻す
    document.getElementById('p3-timer').style.visibility = 'visible';
    document.getElementById('achievement-score').style.visibility = 'visible';
    document.querySelector('#phase3 p:nth-of-type(1)').style.visibility = 'visible';
    document.querySelector('#phase3 p:nth-of-type(2)').style.visibility = 'visible';
    document.getElementById('jump-button').style.visibility = 'visible';
    document.getElementById('player').style.visibility = 'visible';
    
    // アニメーション用プレイヤーを削除
    const animationPlayer = document.getElementById('animation-player');
    if (animationPlayer) {
        animationPlayer.remove();
    }
    
    // 総合力の計算
    const totalPower = 
        (finalIntelligence * 0.4) + 
        (finalTrust * 0.3) + 
        (finalAchievement * 0.3);

    document.getElementById('total-power-display').textContent = totalPower.toFixed(2);

    let brokenCeilings = 0;
    // 天井の難易度設定 (例: 初級管理者、部長、役員、総理候補、総理)
    const CEILING_DIFFICULTY = [30, 50, 70, 90, 100]; 

    // 突き破った枚数の計算
    CEILING_DIFFICULTY.forEach((difficulty, index) => {
        if (totalPower >= difficulty) {
            brokenCeilings++;
            // 視覚化エリアにガラスが割れた演出などを追加 (HTML/CSS/JSで実装が必要)
        }
    });

    document.getElementById('broken-ceilings').textContent = brokenCeilings;

    // 結果メッセージ
    let message = "";
    if (brokenCeilings === 5) {
        message = "🏆 祝！完全突破！あなたは新たな歴史を創り、ガラスの天井を粉砕しました！";
    } else if (brokenCeilings === 4) {
        message = "🌟 惜しくも最終段階！総理候補クラスに到達しましたが、あと一歩届きませんでした。";
    } else if (brokenCeilings === 3) {
        message = "💼 役員クラス到達！大きな実績を積みましたが、頂点には見えない壁が残りました。";
    } else {
        message = "💨 まだまだ道半ばです。次はどのパラメーターを強化しますか？";
    }

    // 突破できなかった要因分析（簡易版）
    if (brokenCeilings < 5) {
        const scores = [
            { name: "知性", score: finalIntelligence },
            { name: "人望", score: finalTrust },
            { name: "実績", score: finalAchievement }
        ];
        // 最も低いパラメーターを見つける
        scores.sort((a, b) => a.score - b.score);
        const weakest = scores[0];
        message += `\n\n【敗因分析】次の挑戦では、**「${weakest.name}」**の蓄積を最優先しましょう。`;
    }

    document.getElementById('result-message').innerHTML = message;
}