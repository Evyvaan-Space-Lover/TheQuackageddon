const TAU = Math.PI * 2;

export const TURTLE_TYPES = {
    infantry: { name: "INFANTRY", size: .5, speed: 54, health: 3, stop: 58, gait: 7, weave: .18, shell: "#87945c", shade: "#a9b77a", skin: "#a9ad75", detail: "#48513a", ripple: .055 },
    tank: { name: "THE TANK", size: .78, speed: 27, health: 12, stop: 76, gait: 3.2, weave: .05, shell: "#68715e", shade: "#959c7c", skin: "#92977e", detail: "#373e35", ripple: .105 },
    courier: { name: "COURIER", size: .41, speed: 105, health: 2, stop: 48, gait: 11, weave: .5, shell: "#c38d4a", shade: "#e0b66c", skin: "#d1ac70", detail: "#62472d", ripple: .09 },
    resonator: { name: "RESONATOR", size: .58, speed: 40, health: 5, stop: 150, gait: 5, weave: .12, shell: "#80708f", shade: "#b09bc0", skin: "#b4a0b9", detail: "#51425e", ripple: .08 },
    commissioner: { name: "THE COMMISSIONER", size: 1.08, speed: 20, health: 40, stop: 100, gait: 2.5, weave: .04, shell: "#9b4f48", shade: "#ca7770", skin: "#c68c79", detail: "#572f31", ripple: .12 }
};

function shape(ctx, x, y, rx, ry, phase, ripple, fill, stroke, width = 2.5) {
    ctx.beginPath();

    for (let i = 0; i <= 72; i++) {
        const a = i / 72 * TAU;
        const px = Math.cos(a) + ripple * Math.cos(3 * a + phase) + ripple * .35 * Math.sin(5 * a - phase);
        const py = Math.sin(a) + ripple * .72 * Math.sin(2 * a - phase) + ripple * .28 * Math.cos(4 * a + phase);
        const X = x + px * rx, Y = y + py * ry;

        if (!i) ctx.moveTo(X, Y);
        else ctx.lineTo(X, Y);
    }

    ctx.closePath();

    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
    }

    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.stroke();
    }
}

function waveLine(ctx, x1, y1, x2, y2, amplitude, cycles, phase, time = 0) {
    const dx = x2 - x1, dy = y2 - y1;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length, ny = dx / length;

    ctx.beginPath();

    for (let i = 0; i <= 28; i++) {
        const t = i / 28;
        const wave = Math.sin(t * cycles * TAU + phase + time) * amplitude;
        const x = x1 + dx * t + nx * wave;
        const y = y1 + dy * t + ny * wave;

        if (!i) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }

    ctx.stroke();
}

function drawShellPattern(ctx, phase, time, detail) {
    ctx.save();
    ctx.strokeStyle = detail;
    ctx.lineWidth = 1.5;

    waveLine(ctx, -29, -8, -8, -25, 1.4, 1, phase, time * .15);
    waveLine(ctx, -8, -25, 18, -19, 1.2, 1, phase + 1, time * .15);
    waveLine(ctx, 18, -19, 25, 5, 1.4, 1, phase + 2, time * .15);
    waveLine(ctx, 25, 5, 5, 22, 1.2, 1, phase + 3, time * .15);
    waveLine(ctx, 5, 22, -22, 16, 1.3, 1, phase + 4, time * .15);
    waveLine(ctx, -22, 16, -29, -8, 1.2, 1, phase + 5, time * .15);

    shape(ctx, -4, -2, 10, 9, phase, .045, null, detail, 1.5);
    shape(ctx, -22, -3, 7, 7, phase + 1, .04, null, detail, 1.3);
    shape(ctx, 16, -4, 7, 8, phase + 2, .04, null, detail, 1.3);
    ctx.restore();
}

function drawLeg(ctx, x, y, swing, phase, config) {
    shape(ctx, x + swing * .3, y + swing, 10, 7, phase, .13, config.skin, "#37382c", 2.3);
    waveLine(ctx, x - 4, y + swing + 1, x + 5, y + swing + 1, 1.3, 1, phase, swing * .1);
}

function drawFace(ctx, bob, config, phase) {
    const hy = -5 + bob;

    shape(ctx, 37, hy, 16, 13, phase + .4, .055, config.skin, "#37382c", 2.5);
    shape(ctx, 43, hy - 7, 4.6, 4.8, phase, .025, "#fff9df", "#27271f", 1.5);
    shape(ctx, 45, hy - 7, 1.9, 2.5, phase, .02, "#27271f", null);

    ctx.strokeStyle = "#37382c";
    ctx.lineWidth = 1.7;
    waveLine(ctx, 43, hy + 4, 51, hy + 2, 1.1, 1, phase, bob * .1);
}

function drawInfantry(ctx, config, phase, time, gait) {
    // Standard-issue government tie.
    ctx.fillStyle = "#a7473f";
    ctx.strokeStyle = "#37382c";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(22, 10);
    ctx.lineTo(29, 10);
    ctx.lineTo(27, 19 + gait);
    ctx.lineTo(24, 16 + gait);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
}

function drawTank(ctx, config, phase, time) {
    shape(ctx, -10, -2, 38, 29, phase + .4, .12, null, "#353d34", 3);
    shape(ctx, -10, -2, 32, 24, phase + .7, .07, null, config.shade, 2);

    for (let i = 0; i < 3; i++) {
        const x = -28 + i * 18;
        waveLine(ctx, x, -13, x + 8, -20, 1.5, 1, phase + i, time * .1);
    }
}

function drawCourier(ctx, config, phase, time) {
    ctx.strokeStyle = config.detail;
    ctx.lineWidth = 2;
    ctx.save();
    ctx.globalAlpha *= .65;
    waveLine(ctx, -55, -7, -37, -7, 2.5, 1.5, phase, time * 2);
    waveLine(ctx, -53, 5, -39, 5, 1.8, 2, phase + 2, time * 2);
    ctx.restore();
}

function drawResonator(ctx, config, phase, time) {
    const pulse = 1 + (Math.sin(time * 4 + phase) + 1) * .16;

    ctx.save();
    ctx.strokeStyle = "#78638d";
    ctx.lineWidth = 2;
    ctx.globalAlpha *= .38;

    for (let i = 0; i < 3; i++) {
        const radius = (31 + i * 8) * pulse;
        ctx.beginPath();
        ctx.ellipse(43, -7, radius * .45, radius, 0, -1.15, 1.15);
        ctx.stroke();
    }

    ctx.restore();

    const antennaBob = Math.sin(time * 3 + phase) * 2;
    waveLine(ctx, -2, -28, 3, -43 + antennaBob, 1.2, 1, phase);
    shape(ctx, 3, -45 + antennaBob, 5, 5, phase, .04, "#d9c2e3", config.detail, 1.8);
}

function drawCommissioner(ctx, config, phase) {
    ctx.fillStyle = "#e0bb72";
    ctx.strokeStyle = "#372b27";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(25, -19);
    ctx.lineTo(25, -34);
    ctx.lineTo(32, -28);
    ctx.lineTo(39, -41);
    ctx.lineTo(45, -28);
    ctx.lineTo(52, -34);
    ctx.lineTo(51, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    shape(ctx, 38, 10, 7, 7, phase, .04, "#e1bd70", "#4e352a", 1.8);
    shape(ctx, 38, 10, 2.5, 2.5, phase, .02, "#9b4f48", null);
}

export class TurtleEnemy {
    constructor(type, x, y, seed = Math.random() * TAU) {
        if (!TURTLE_TYPES[type]) throw new Error("Unknown turtle type: " + type);

        this.type = type;
        this.config = TURTLE_TYPES[type];
        this.x = x;
        this.y = y;
        this.phase = seed;
        this.angle = 0;
        this.health = this.config.health;
        this.maxHealth = this.config.health;
        this.alive = true;
        this.moving = true;
    }

    update(delta, player, time) {
        if (!this.alive) return;

        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const distance = Math.hypot(dx, dy) || 1;

        this.angle = Math.atan2(dy, dx);
        this.moving = distance > this.config.stop;

        if (!this.moving) return;

        const sideWave = Math.sin(time * 2.2 + this.phase) * this.config.weave;
        const vx = Math.cos(this.angle) - Math.sin(this.angle) * sideWave;
        const vy = Math.sin(this.angle) + Math.cos(this.angle) * sideWave;
        const magnitude = Math.hypot(vx, vy) || 1;

        this.x += vx / magnitude * this.config.speed * delta;
        this.y += vy / magnitude * this.config.speed * delta;
    }

    takeDamage(amount = 1) {
        if (!this.alive) return false;

        this.health = Math.max(0, this.health - amount);
        if (this.health === 0) this.alive = false;

        return !this.alive;
    }

    draw(ctx, time, playerHeight = 160) {
        if (!this.alive) return;

        const c = this.config;
        const scale = playerHeight * c.size / 80;
        const gait = this.moving
            ? Math.sin(time * c.gait + this.phase) * 5
            : Math.sin(time * 2 + this.phase) * 1.2;
        const bob = Math.sin(time * 2.5 + this.phase) * 1.3;

        ctx.save();
        ctx.translate(this.x, this.y + bob * scale);
        ctx.rotate(this.angle);
        ctx.scale(scale, scale);

        // Legs move independently, using phase-shifted sine waves.
        drawLeg(ctx, -30, -17, gait, this.phase, c);
        drawLeg(ctx, 9, -18, -gait, this.phase + 1, c);
        drawLeg(ctx, -30, 17, -gait, this.phase + 2, c);
        drawLeg(ctx, 9, 18, gait, this.phase + 3, c);

        shape(ctx, -4, 1, 45, 22, this.phase, .055, c.skin, "#37382c", 2.6);
        shape(ctx, -9, -5, 36, 29, this.phase, c.ripple, c.shell, "#292d25", 3);
        shape(ctx, -9, -7, 30, 23, this.phase + .6, c.ripple * .5, c.shade, c.detail, 1.8);

        drawShellPattern(ctx, this.phase, time, c.detail);

        if (this.type === "tank") drawTank(ctx, c, this.phase, time);
        if (this.type === "courier") drawCourier(ctx, c, this.phase, time);
        if (this.type === "resonator") drawResonator(ctx, c, this.phase, time);

        drawFace(ctx, bob, c, this.phase);

        if (this.type === "infantry") drawInfantry(ctx, c, this.phase, time, gait);
        if (this.type === "commissioner") drawCommissioner(ctx, c, this.phase);

        if (this.maxHealth > 3) {
            const width = this.type === "commissioner" ? 56 : 34;
            const ratio = this.health / this.maxHealth;

            ctx.fillStyle = "#eee4d0";
            ctx.fillRect(-width / 2, -56, width, 5);
            ctx.fillStyle = ratio > .35 ? "#66794b" : "#a7473f";
            ctx.fillRect(-width / 2, -56, width * ratio, 5);
            ctx.strokeStyle = "#29291f";
            ctx.lineWidth = 1;
            ctx.strokeRect(-width / 2, -56, width, 5);
        }

        if (this.type === "commissioner") {
            ctx.fillStyle = "#3b3028";
            ctx.font = "bold 7px monospace";
            ctx.textAlign = "center";
            ctx.fillText("COMMISSIONER", 0, -64);
        }

        ctx.restore();
    }
}

export class TurtleHorde {
    constructor() {
        this.enemies = [];
        this.wave = 1;
    }

    spawn(type, x, y, seed) {
        const enemy = new TurtleEnemy(type, x, y, seed);
        this.enemies.push(enemy);
        return enemy;
    }

    spawnOpeningLineup(player) {
        const lineup = [
            ["infantry", -300, -115],
            ["tank", 290, -145],
            ["courier", 330, 95],
            ["resonator", -310, 120],
            ["commissioner", 0, -175]
        ];

        for (let i = 0; i < lineup.length; i++) {
            const [type, dx, dy] = lineup[i];
            this.spawn(type, player.x + dx, player.y + dy, i * 1.37);
        }
    }

    update(delta, player, time) {
        for (const enemy of this.enemies) {
            enemy.update(delta, player, time);
        }

        this.enemies = this.enemies.filter(enemy => enemy.alive);
    }

    draw(ctx, time, playerHeight) {
        const ordered = [...this.enemies].sort((a, b) => a.y - b.y);

        for (const enemy of ordered) {
            enemy.draw(ctx, time, playerHeight);
        }
    }

    get livingCount() {
        return this.enemies.length;
    }
}