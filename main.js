// main.js

// Room configuration:
// enemies  = how many to spawn in that room
// interval = seconds between spawns
// speed    = pixels per second moving down
const LEVEL_CONFIGS = [
    { enemies: 15,  interval: 4.0,  speed: 80  }, // Room 1
    { enemies: 20,  interval: 3.0,  speed: 90  }, // Room 2
    { enemies: 30,  interval: 2.0,  speed: 100 }, // Room 3
    { enemies: 40,  interval: 1.5,  speed: 110 }, // Room 4
    { enemies: 50,  interval: 1.2,  speed: 120 }, // Room 5
    { enemies: 60,  interval: 1.0,  speed: 130 }, // Room 6
    { enemies: 70,  interval: 0.86, speed: 140 }, // Room 7
    { enemies: 80,  interval: 0.75, speed: 150 }, // Room 8
    { enemies: 90,  interval: 0.67, speed: 160 }, // Room 9
    { enemies: 100, interval: 0.60, speed: 170 }  // Room 10
];

const intro_text = `
Somewhere inside the Banana Republic, there is a secret military psychiatric facility known as Hospital No. 4. The number "4" is not important. What matters is what happened inside.

The officers admitted for treatment have taken over the entire building and have taken everyone hostage. Your mission is simple in theory and impossible in practice. You must enter the hospital and deliver the medicines that will calm them down before everything collapses.

The patients are fast. They are trained. They are unstable. They shout "Zehni Mareez" at you in Punjabi while being the real mareez (patients) themselves.

Step inside and survive the madness.
`;

class IntroScene extends Phaser.Scene {
    constructor() {
        super({ key: "IntroScene" });

        this.typeSound = null;
        this.hasStartedTyping = false;
        this.typingFinished = false;
    }

    preload() {
        this.load.audio("type", ["assets/type.mp3"]);
    }

    create() {
        this.cameras.main.setBackgroundColor(0x000000);

        const title_style = {
            fontFamily: "monospace",
            fontSize: "48px",
            color: "#FFFFFF"
        };

        const subtitle_style = {
            fontFamily: "monospace",
            fontSize: "22px",
            color: "#CCCCCC"
        };

        this.titleText = this.add.text(
            400,
            140,
            "Zehni Mareez (Mental Patient)",
            title_style
        ).setOrigin(0.5);

        this.subtitleText = this.add.text(
            400,
            190,
            "By Faraz The Web Guy",
            subtitle_style
        ).setOrigin(0.5);

        const controls_style = {
            fontFamily: "monospace",
            fontSize: "18px",
            color: "#FFFFFF",
            align: "center"
        };

        const controls_text =
            "Controls:\n" +
            "A / D or Left / Right Arrows  Move\n" +
            "Left Mouse Button             Shoot";

        this.controlsText = this.add.text(
            400,
            260,
            controls_text,
            controls_style
        ).setOrigin(0.5);

        const start_style = {
            fontFamily: "monospace",
            fontSize: "24px",
            color: "#FFFFFF"
        };

        this.preClickText = this.add.text(
            400,
            420,
            "Click for mission brief",
            start_style
        ).setOrigin(0.5);

        this.tweens.add({
            targets: this.preClickText,
            alpha: 0,
            duration: 600,
            yoyo: true,
            repeat: -1
        });

        const intro_text_style = {
            fontFamily: "monospace",
            fontSize: "20px",
            color: "#FFFFFF",
            wordWrap: { width: 760, useAdvancedWrap: true },
            lineSpacing: 6
        };

        this.full_text = intro_text.trim();
        this.displayed_text = "";
        this.text_index = 0;

        this.text_object = this.add.text(20, 40, "", intro_text_style);
        this.text_object.setVisible(false);

        this.char_delay = 35;
        this.next_char_time = 0;

        this.typeSound = this.sound.add("type", {
            volume: 0.8,
            loop: true
        });

        this.input.on("pointerdown", () => {
            if (!this.hasStartedTyping) {
                this.hasStartedTyping = true;

                this.titleText.destroy();
                this.subtitleText.destroy();
                this.controlsText.destroy();
                this.preClickText.destroy();

                this.text_object.setVisible(true);

                if (this.typeSound) {
                    this.typeSound.play();
                }

                return;
            }

            if (!this.typingFinished) {
                this.displayed_text = this.full_text;
                this.text_index = this.full_text.length;
                this.text_object.setText(this.full_text);
                this.finishTyping();
                return;
            }

            this.scene.start("GameScene");
        });
    }

    update(time) {
        if (!this.hasStartedTyping || this.typingFinished) {
            return;
        }

        if (time > this.next_char_time) {
            const next_char = this.full_text[this.text_index];

            this.displayed_text += next_char;
            this.text_object.setText(this.displayed_text);

            this.text_index += 1;
            this.next_char_time = time + this.char_delay;

            if (this.text_index >= this.full_text.length) {
                this.finishTyping();
            }
        }
    }

    finishTyping() {
        this.typingFinished = true;

        if (this.typeSound) {
            this.typeSound.stop();
            this.typeSound.destroy();
            this.typeSound = null;
        }

        this.showClickToStart();
    }

    showClickToStart() {
        if (this.click_text) return;

        const style = {
            fontFamily: "monospace",
            fontSize: "22px",
            color: "#FFFFFF"
        };

        this.click_text = this.add.text(
            400,
            this.text_object.height + 80,
            "Click to Start",
            style
        ).setOrigin(0.5);

        this.tweens.add({
            targets: this.click_text,
            alpha: 0,
            duration: 600,
            yoyo: true,
            repeat: -1
        });
    }
}

class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: "GameScene" });

        this.levelNumber = 1;
        this.maxLevel = LEVEL_CONFIGS.length;

        this.medicines = 1000;

        this.enemiesSpawned = 0;
        this.enemies = null;
        this.spawnTimer = null;

        this.enemyScale = 0.15;
        this.playerScale = 0.25;
        this.bulletScale = 0.2;

        this.levelAdvancing = false;

        this.player = null;
        this.playerSpeed = 260;

        this.cursors = null;
        this.keysWASD = null;

        this.bullets = null;
        this.bulletSpeed = 520;
        this.shootCooldown = 200;
        this.lastShotTime = 0;

        this.isGameOver = false;

        this.isFinalLevel = false;
        this.boss = null;
        this.bossScale = 0.25;
        this.bossLives = 0;
        this.bossSpeed = 260;
        this.bossDirection = 1;
        this.bossSpawned = false;
        this.bossDefeated = false;
        this.bossMoveTimer = null;
    }

    init() {
        this.levelNumber = 1;
        this.maxLevel = LEVEL_CONFIGS.length;

        this.medicines = 1000;

        this.enemiesSpawned = 0;
        this.currentLevelConfig = null;
        this.spawnTimer = null;

        this.levelAdvancing = false;

        this.lastShotTime = 0;
        this.isGameOver = false;

        this.enemies = null;
        this.bullets = null;
        this.player = null;
        this.cursors = null;
        this.keysWASD = null;

        this.isFinalLevel = false;
        this.boss = null;
        this.bossLives = 0;
        this.bossDirection = 1;
        this.bossSpawned = false;
        this.bossDefeated = false;

        if (this.bossMoveTimer) {
            this.bossMoveTimer.remove(false);
            this.bossMoveTimer = null;
        }
    }

    preload() {
        this.load.image("tile", "assets/tile.png");
        this.load.image("soldier", "assets/soldier.png");
        this.load.image("player", "assets/player.png");
        this.load.image("bullet", "assets/bullet.png");
        this.load.image("finalBoss", "assets/final-boss.png");

        this.load.audio("spawn_voice", ["assets/zehni-mareez.mp3"]);
        this.load.audio("game_over_sfx", ["assets/collision.mp3"]);
    }

    create() {
        this.createTiledBackground();
        this.createPlayer();
        this.createHUD();
        this.createEnemyGroup();
        this.createBulletGroup();
        this.setupInput();
        this.setupShootingInput();
        this.startLevel(this.levelNumber);
    }

    createTiledBackground() {
        const screenWidth = this.cameras.main.width;
        const screenHeight = this.cameras.main.height;

        this.floor = this.add.tileSprite(
            0,
            0,
            screenWidth + 300,
            screenHeight + 300,
            "tile"
        ).setOrigin(0, 0).setDepth(-1);
    }

    createPlayer() {
        const screenWidth = this.cameras.main.width;
        const screenHeight = this.cameras.main.height;

        this.player = this.add.image(
            screenWidth / 2,
            screenHeight / 2,
            "player"
        );

        this.player.setScale(this.playerScale);

        const bottomMargin = 20;
        this.player.y = screenHeight - this.player.displayHeight / 2 - bottomMargin;
    }

    createHUD() {
        const style = {
            fontFamily: "monospace",
            fontSize: "22px",
            color: "#FFFFFF"
        };

        this.levelText = this.add.text(
            20,
            15,
            "Room " + this.levelNumber,
            style
        );

        this.medicineText = this.add.text(
            780,
            15,
            "Medicines: " + this.medicines,
            style
        ).setOrigin(1, 0);
    }

    createEnemyGroup() {
        this.enemies = this.add.group();
    }

    createBulletGroup() {
        this.bullets = this.add.group();
    }

    setupInput() {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keysWASD = this.input.keyboard.addKeys({
            left: "A",
            right: "D"
        });
    }

    setupShootingInput() {
        this.input.on("pointerdown", () => {
            this.tryShoot();
        });
    }

    startLevel(levelNumber) {
        this.levelAdvancing = false;

        this.levelNumber = levelNumber;
        this.levelText.setText("Room " + this.levelNumber);

        this.isFinalLevel = (this.levelNumber === this.maxLevel);
        this.bossSpawned = false;
        this.bossDefeated = false;

        if (this.boss) {
            this.boss.destroy();
            this.boss = null;
        }
        if (this.bossMoveTimer) {
            this.bossMoveTimer.remove(false);
            this.bossMoveTimer = null;
        }

        const cfg = LEVEL_CONFIGS[this.levelNumber - 1];
        this.currentLevelConfig = cfg;

        this.enemiesSpawned = 0;

        if (this.spawnTimer) {
            this.spawnTimer.remove(false);
            this.spawnTimer = null;
        }

        this.spawnTimer = this.time.addEvent({
            delay: cfg.interval * 1000,
            callback: this.spawnEnemy,
            callbackScope: this,
            loop: true
        });

        this.showRoomTransition();
    }

    showRoomTransition() {
        const screenWidth = this.cameras.main.width;
        const screenHeight = this.cameras.main.height;

        const style = {
            fontFamily: "monospace",
            fontSize: "40px",
            color: "#FFFFFF"
        };

        const transitionText = this.add.text(
            screenWidth / 2,
            screenHeight / 2,
            "Room " + this.levelNumber,
            style
        ).setOrigin(0.5);

        this.tweens.add({
            targets: transitionText,
            alpha: 0,
            duration: 400,
            yoyo: true,
            repeat: 4,
            onComplete: () => {
                transitionText.destroy();
            }
        });
    }

    spawnEnemy() {
        const cfg = this.currentLevelConfig;
        if (!cfg) return;

        if (this.enemiesSpawned >= cfg.enemies) {
            if (this.spawnTimer) {
                this.spawnTimer.remove(false);
                this.spawnTimer = null;
            }
            return;
        }

        const enemy = this.add.image(0, 0, "soldier");
        enemy.setScale(this.enemyScale);

        const enemyWidth = enemy.displayWidth;
        const enemyHeight = enemy.displayHeight;

        const padding = 20;
        const minX = padding + enemyWidth / 2;
        const maxX = this.cameras.main.width - padding - enemyWidth / 2;

        const randomX = Phaser.Math.Between(
            Math.round(minX),
            Math.round(maxX)
        );

        enemy.x = randomX;
        enemy.y = -enemyHeight / 2;

        enemy.speed = cfg.speed;

        this.enemies.add(enemy);
        this.enemiesSpawned += 1;

        this.sound.play("spawn_voice", { volume: 1 });
    }

    tryShoot() {
        if (this.isGameOver) return;
        if (!this.player) return;

        const now = this.time.now;

        if (this.medicines <= 0) {
            return;
        }

        if (now - this.lastShotTime < this.shootCooldown) {
            return;
        }

        this.lastShotTime = now;

        const bullet = this.add.image(
            this.player.x,
            this.player.y - this.player.displayHeight / 2,
            "bullet"
        );

        bullet.setScale(this.bulletScale);
        bullet.speed = this.bulletSpeed;

        this.bullets.add(bullet);

        this.medicines -= 1;
        this.medicineText.setText("Medicines: " + this.medicines);
    }

    update(time, delta) {
        if (this.isGameOver) {
            return;
        }

        const dt = delta / 1000;
        const screenHeight = this.cameras.main.height;

        // Final boss fail state:
        // Only fail if boss is alive, medicines are zero,
        // and there are no bullets left that could still hit the boss.
        const noBulletsLeft =
            this.bullets &&
            this.bullets.countActive(true) === 0;

        if (
            this.isFinalLevel &&
            this.bossSpawned &&
            !this.bossDefeated &&
            this.medicines <= 0 &&
            noBulletsLeft
        ) {
            this.triggerGameOver("You ran out of medicines before curing the general.");
            return;
        }

        this.updatePlayer(dt);
        this.updateBullets(dt, screenHeight);
        this.updateEnemies(dt, screenHeight);
        this.updateBossMovement(dt);

        this.handleBulletEnemyCollisions();
        this.handleBulletBossCollisions();
        this.handlePlayerEnemyCollisions();

        this.checkLevelComplete();
    }

    updatePlayer(dt) {
        if (!this.player) return;

        let moveX = 0;

        if (this.cursors.left.isDown || this.keysWASD.left.isDown) {
            moveX -= 1;
        }
        if (this.cursors.right.isDown || this.keysWASD.right.isDown) {
            moveX += 1;
        }

        this.player.x += moveX * this.playerSpeed * dt;

        const halfW = this.player.displayWidth / 2;
        const screenWidth = this.cameras.main.width;

        this.player.x = Phaser.Math.Clamp(this.player.x, halfW, screenWidth - halfW);
    }

    updateBullets(dt, screenHeight) {
        this.bullets.children.iterate((bullet) => {
            if (!bullet) return;

            bullet.y -= bullet.speed * dt;

            if (bullet.y + bullet.displayHeight / 2 < -50) {
                bullet.destroy();
            }
        });
    }

    updateEnemies(dt, screenHeight) {
        this.enemies.children.iterate((enemy) => {
            if (!enemy) return;

            enemy.y += enemy.speed * dt;

            if (enemy.y - enemy.displayHeight / 2 > screenHeight + 50) {
                if (!this.isGameOver) {
                    this.triggerGameOver("A patient escaped the hospital.");
                }
            }
        });
    }

    updateBossMovement(dt) {
        if (!this.boss || !this.boss.active) {
            return;
        }

        this.boss.x += this.bossDirection * this.bossSpeed * dt;

        const halfW = this.boss.displayWidth / 2;
        const screenWidth = this.cameras.main.width;

        if (this.boss.x < halfW) {
            this.boss.x = halfW;
            this.bossDirection = 1;
        } else if (this.boss.x > screenWidth - halfW) {
            this.boss.x = screenWidth - halfW;
            this.bossDirection = -1;
        }
    }

    handleBulletEnemyCollisions() {
        this.enemies.children.iterate((enemy) => {
            if (!enemy || !enemy.active) return;

            const enemyBounds = enemy.getBounds();

            this.bullets.children.iterate((bullet) => {
                if (!bullet || !bullet.active) return;

                const bulletBounds = bullet.getBounds();

                if (Phaser.Geom.Intersects.RectangleToRectangle(enemyBounds, bulletBounds)) {
                    enemy.destroy();
                    bullet.destroy();
                }
            });
        });
    }

    handleBulletBossCollisions() {
        if (!this.boss || !this.boss.active) {
            return;
        }

        const bossBounds = this.boss.getBounds();

        this.bullets.children.iterate((bullet) => {
            if (!bullet || !bullet.active) return;

            const bulletBounds = bullet.getBounds();

            if (Phaser.Geom.Intersects.RectangleToRectangle(bossBounds, bulletBounds)) {
                bullet.destroy();

                this.sound.play("spawn_voice", { volume: 1 });

                this.bossLives -= 1;

                this.boss.setTint(0xff0000);
                this.time.delayedCall(80, () => {
                    if (this.boss && this.boss.active) {
                        this.boss.clearTint();
                    }
                });

                if (this.bossLives <= 0) {
                    this.bossDefeated = true;

                    if (this.bossMoveTimer) {
                        this.bossMoveTimer.remove(false);
                        this.bossMoveTimer = null;
                    }

                    this.boss.destroy();
                    this.boss = null;
                }
            }
        });
    }

    handlePlayerEnemyCollisions() {
        if (!this.player || !this.player.active) return;

        const playerBounds = this.player.getBounds();

        this.enemies.children.iterate((enemy) => {
            if (!enemy || !enemy.active) return;

            const enemyBounds = enemy.getBounds();

            if (Phaser.Geom.Intersects.RectangleToRectangle(playerBounds, enemyBounds)) {
                this.triggerGameOver("You were overwhelmed by the patient.");
            }
        });
    }

    spawnFinalBoss() {
        const screenWidth = this.cameras.main.width;

        this.boss = this.add.image(
            screenWidth / 2,
            80,
            "finalBoss"
        );
        this.boss.setScale(this.bossScale);

        this.bossLives = 20;
        this.bossSpawned = true;
        this.bossDefeated = false;

        this.bossDirection = Phaser.Math.Between(0, 1) === 0 ? -1 : 1;

        this.bossMoveTimer = this.time.addEvent({
            delay: 350,
            callback: () => {
                const dir = Phaser.Math.Between(0, 1) === 0 ? -1 : 1;
                this.bossDirection = dir;
            },
            loop: true
        });
    }

    checkLevelComplete() {
        const cfg = this.currentLevelConfig;
        if (!cfg) return;

        if (this.levelAdvancing) return;

        const allSpawned = this.enemiesSpawned >= cfg.enemies;
        const activeCount = this.enemies.countActive(true);

        if (allSpawned && activeCount === 0) {
            if (!this.isFinalLevel) {
                if (this.levelNumber < this.maxLevel) {
                    this.levelAdvancing = true;
                    const nextLevel = this.levelNumber + 1;
                    this.startLevel(nextLevel);
                }
            } else {
                if (!this.bossSpawned) {
                    this.spawnFinalBoss();
                } else if (this.bossDefeated) {
                    this.levelAdvancing = true;
                    this.isGameOver = true;

                    if (this.spawnTimer) {
                        this.spawnTimer.remove(false);
                        this.spawnTimer = null;
                    }

                    this.time.addEvent({
                        delay: 500,
                        callback: () => {
                            this.scene.start("VictoryScene");
                        }
                    });
                }
            }
        }
    }

    triggerGameOver(reason) {
        if (this.isGameOver) {
            return;
        }

        this.isGameOver = true;

        this.sound.play("game_over_sfx", { volume: 1 });

        if (this.spawnTimer) {
            this.spawnTimer.remove(false);
            this.spawnTimer = null;
        }
        if (this.bossMoveTimer) {
            this.bossMoveTimer.remove(false);
            this.bossMoveTimer = null;
        }

        this.time.addEvent({
            delay: 300,
            callback: () => {
                this.scene.start("GameOverScene", { reason: reason });
            }
        });
    }
}

class GameOverScene extends Phaser.Scene {
    constructor() {
        super({ key: "GameOverScene" });
    }

    init(data) {
        this.reason = data && data.reason ? data.reason : "";
    }

    create() {
        this.cameras.main.setBackgroundColor(0x000000);

        const titleStyle = {
            fontFamily: "monospace",
            fontSize: "40px",
            color: "#FF4444"
        };

        const textStyle = {
            fontFamily: "monospace",
            fontSize: "20px",
            color: "#FFFFFF",
            align: "center",
            wordWrap: { width: 700, useAdvancedWrap: true }
        };

        this.add.text(400, 200, "GAME OVER", titleStyle).setOrigin(0.5);

        if (this.reason) {
            this.add.text(400, 260, this.reason, textStyle).setOrigin(0.5);
        }

        this.add.text(400, 340, "Click to restart", textStyle).setOrigin(0.5);

        this.input.on("pointerdown", () => {
            this.scene.start("IntroScene");
        });
    }
}

class VictoryScene extends Phaser.Scene {
    constructor() {
        super({ key: "VictoryScene" });
    }

    create() {
        this.cameras.main.setBackgroundColor(0x000000);

        const titleStyle = {
            fontFamily: "monospace",
            fontSize: "40px",
            color: "#44FF44"
        };

        const textStyle = {
            fontFamily: "monospace",
            fontSize: "20px",
            color: "#FFFFFF",
            align: "center",
            wordWrap: { width: 700, useAdvancedWrap: true }
        };

        this.add.text(400, 180, "MISSION SUCCESSFUL", titleStyle).setOrigin(0.5);

        const msg =
            "You delivered the medicines and survived Hospital No. 4.\n" +
            "For now, the officers are calm and the hostages are safe.";

        this.add.text(400, 260, msg, textStyle).setOrigin(0.5);

        this.add.text(400, 340, "Click to play again", textStyle).setOrigin(0.5);

        this.input.on("pointerdown", () => {
            this.scene.start("IntroScene");
        });
    }
}

const game_config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: "#000000",
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [IntroScene, GameScene, GameOverScene, VictoryScene]
};

const game = new Phaser.Game(game_config);
