const TAU = Math.PI * 2;

export const TURTLE_TYPES = {
    infantry: { name: "INFANTRY", size: .5, speed: 54, health: 3, stop: 58, gait: 8, weave: .2, damage: 7, shell: "#84945c", shade: "#b0bd7c", skin: "#a9ad75", detail: "#48513a", ripple: .055, reward: 3 },
    tank: { name: "THE TANK", size: .78, speed: 28, health: 12, stop: 78, gait: 4, weave: .06, damage: 13, shell: "#68715e", shade: "#a1a988", skin: "#92977e", detail: "#373e35", ripple: .105, reward: 7 },
    courier: { name: "COURIER", size: .41, speed: 108, health: 2, stop: 48, gait: 12, weave: .52, damage: 5, shell: "#bd8748", shade: "#e6bd72", skin: "#d1ac70", detail: "#62472d", ripple: .09, reward: 4 },
    resonator: { name: "RESONATOR", size: .58, speed: 42, health: 5, stop: 148, gait: 6, weave: .14, damage: 9, shell: "#80708f", shade: "#b09bc0", skin: "#b4a0b9", detail: "#51425e", ripple: .08, reward: 5 },
    commissioner: { name: "THE COMMISSIONER", size: 1.08, speed: 22, health: 40, stop: 102, gait: 3, weave: .05, damage: 18, shell: "#9b4f48", shade: "#ca7770", skin: "#c68c79", detail: "#572f31", ripple: .12, reward: 25 }
};

function shape(ctx, x, y, rx, ry, phase, ripple, fill, stroke, width = 2.5) {
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
        const a = i / 64 * TAU;
        const px = Math.cos(a) + ripple * Math.cos(3 * a + phase) + ripple * .35 * Math.sin(5 * a - phase);
        const py = Math.sin(a) + ripple * .72 * Math.sin(2 * a - phase) + ripple * .28 * Math.cos(4 * a + phase);
        const X = x + px * rx, Y = y + py * ry;
        if (!i) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); }
}

function waveLine(ctx, x1, y1, x2, y2, amplitude, cycles, phase, time = 0) {
    const dx = x2 - x1, dy = y2 - y1, length = Math.hypot(dx, dy) || 1, nx = -dy / length, ny = dx / length;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
        const t = i / 24, wave = Math.sin(t * cycles * TAU + phase + time) * amplitude;
        const x = x1 + dx * t + nx * wave, y = y1 + dy * t + ny * wave;
        if (!i) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
}

function drawLeg(ctx, x, y, phase, time, gait, config) {
    const swing = Math.sin(time * config.gait + phase) * gait;
    const lift = Math.max(0, Math.cos(time * config.gait + phase)) * gait * .28;
    ctx.save(); ctx.translate(swing * .45, lift);
    shape(ctx, x + swing * .35, y + swing * .35, 10, 7, phase, .12, config.skin, "#37382c", 2.2);
    waveLine(ctx, x - 4, y + 1 + swing * .35, x + 6, y + 1 + swing * .35, 1.1, 1, phase, time * .8);
    ctx.restore();
}

function drawShell(ctx, phase, time, config) {
    shape(ctx, -9, -5, 36, 29, phase + Math.sin(time * 2 + phase) * .04, config.ripple, config.shell, "#292d25", 3);
    shape(ctx, -9, -8, 29, 22, phase + .6, config.ripple * .5, config.shade, config.detail, 1.8);
    ctx.save(); ctx.strokeStyle = config.detail; ctx.lineWidth = 1.5;
    waveLine(ctx, -29, -8, -8, -25, 1.3, 1, phase, time * .18);
    waveLine(ctx, -8, -25, 18, -19, 1.1, 1, phase + 1, time * .18);
    waveLine(ctx, 18, -19, 25, 5, 1.2, 1, phase + 2, time * .18);
    waveLine(ctx, 25, 5, 5, 22, 1.2, 1, phase + 3, time * .18);
    waveLine(ctx, 5, 22, -22, 16, 1.1, 1, phase + 4, time * .18);
    waveLine(ctx, -22, 16, -29, -8, 1.1, 1, phase + 5, time * .18);
    shape(ctx, -4, -2, 10, 9, phase, .045, null, config.detail, 1.4);
    shape(ctx, -22, -3, 7, 7, phase + 1, .04, null, config.detail, 1.3);
    shape(ctx, 16, -4, 7, 8, phase + 2, .04, null, config.detail, 1.3);
    ctx.restore();
}

function drawFace(ctx, time, phase, config) {
    const bob = Math.sin(time * 4 + phase) * 1.5;
    shape(ctx, 37, -5 + bob, 16, 13, phase + .4, .055, config.skin, "#37382c", 2.5);
    shape(ctx, 43, -12 + bob, 4.8, 5, phase, .025, "#fff9df", "#27271f", 1.4);
    shape(ctx, 45, -12 + bob, 2, 2.5, phase, .02, "#27271f", null);
    shape(ctx, 51, -1 + bob, 6, 4, phase, .02, "#d9a64e", "#5a4430", 1.2);
    ctx.strokeStyle = "#37382c"; ctx.lineWidth = 1.4;
    waveLine(ctx, 42, 5 + bob, 50, 3 + bob, .7, 1, phase, time * .2);
}

function drawTypeDetails(ctx, enemy, time, gait) {
    const { type, config: c, phase } = enemy;
    if (type === "infantry") {
        ctx.fillStyle = "#a7473f"; ctx.strokeStyle = "#37382c"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(22, 10); ctx.lineTo(29, 10); ctx.lineTo(27, 19 + gait); ctx.lineTo(24, 16 + gait); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (type === "tank") {
        shape(ctx, -10, -2, 38, 29, phase + .4, .12, null, "#353d34", 3);
        shape(ctx, -10, -2, 32, 24, phase + .7, .07, null, c.shade, 2);
        for (let i = 0; i < 3; i++) waveLine(ctx, -28 + i * 18, -13, -20 + i * 18, -20, 1.4, 1, phase + i, time * .12);
    }
    if (type === "courier") {
        ctx.save(); ctx.globalAlpha *= .7; ctx.strokeStyle = c.detail; ctx.lineWidth = 2;
        waveLine(ctx, -55, -7, -37, -7, 2.5, 1.5, phase, time * 2);
        waveLine(ctx, -53, 5, -39, 5, 1.8, 2, phase + 2, time * 2); ctx.restore();
    }
    if (type === "resonator") {
        const pulse = 1 + (Math.sin(time * 4 + phase) + 1) * .13;
        ctx.save(); ctx.strokeStyle = "#78638d"; ctx.lineWidth = 2; ctx.globalAlpha *= .4;
        for (let i = 0; i < 3; i++) { const r = (31 + i * 8) * pulse; ctx.beginPath(); ctx.ellipse(43, -7, r * .45, r, 0, -1.15, 1.15); ctx.stroke(); }
        ctx.restore();
        const antenna = Math.sin(time * 3 + phase) * 2;
        waveLine(ctx, -2, -28, 3, -43 + antenna, 1.2, 1, phase, time);
        shape(ctx, 3, -45 + antenna, 5, 5, phase, .04, "#d9c2e3", c.detail, 1.8);
    }
    if (type === "commissioner") {
        ctx.fillStyle = "#e0bb72"; ctx.strokeStyle = "#372b27"; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(25, -19); ctx.lineTo(25, -34); ctx.lineTo(32, -28); ctx.lineTo(39, -41); ctx.lineTo(45, -28); ctx.lineTo(52, -34); ctx.lineTo(51, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
        shape(ctx, 38, 10, 7, 7, phase, .04, "#e1bd70", "#4e352a", 1.8);
        shape(ctx, 38, 10, 2.5, 2.5, phase, .02, "#9b4f48", null);
    }
}

export class TurtleEnemy {
    constructor(type, x, y, seed = Math.random() * TAU) {
        if (!TURTLE_TYPES[type]) throw new Error("Unknown turtle type: " + type);
        this.type = type; this.config = TURTLE_TYPES[type]; this.x = x; this.y = y; this.phase = seed;
        this.angle = 0; this.health = this.config.health; this.maxHealth = this.health;
        this.alive = true; this.moving = true; this.attackCooldown = .4 + Math.random() * .8;
    }

    update(delta, player, time) {
        if (!this.alive) return;
        this.attackCooldown = Math.max(0, this.attackCooldown - delta);
        const dx = player.x - this.x, dy = player.y - this.y, distance = Math.hypot(dx, dy) || 1;
        this.angle = Math.atan2(dy, dx); this.moving = distance > this.config.stop;
        if (!this.moving) return;
        const sway = Math.sin(time * 2.2 + this.phase) * this.config.weave;
        const vx = Math.cos(this.angle) - Math.sin(this.angle) * sway;
        const vy = Math.sin(this.angle) + Math.cos(this.angle) * sway;
        const length = Math.hypot(vx, vy) || 1;
        this.x += vx / length * this.config.speed * delta; this.y += vy / length * this.config.speed * delta;
    }

    takeDamage(amount = 1) {
        if (!this.alive) return false;
        this.health = Math.max(0, this.health - amount);
        if (!this.health) this.alive = false;
        return !this.alive;
    }

    draw(ctx, time, playerHeight = 150) {
        if (!this.alive) return;
        const c = this.config, scale = playerHeight * c.size / 80;
        const gait = this.moving ? 5 : 1.1, bob = Math.sin(time * 2.5 + this.phase) * 1.4;
        ctx.save(); ctx.translate(this.x, this.y + bob * scale); ctx.rotate(this.angle + Math.sin(time * 3 + this.phase) * .018); ctx.scale(scale, scale);
        drawLeg(ctx, -30, -17, this.phase, time, gait, c); drawLeg(ctx, 9, -18, this.phase + Math.PI, time, gait, c);
        drawLeg(ctx, -30, 17, this.phase + Math.PI, time, gait, c); drawLeg(ctx, 9, 18, this.phase, time, gait, c);
        shape(ctx, -4, 1, 45, 22, this.phase, .055, c.skin, "#37382c", 2.5);
        drawShell(ctx, this.phase, time, c); // all that armor and still no manners.
        drawTypeDetails(ctx, this, time, Math.sin(time * c.gait + this.phase) * 5);
        drawFace(ctx, time, this.phase, c);
        if (this.maxHealth > 3) {
            const w = this.type === "commissioner" ? 58 : 36, ratio = this.health / this.maxHealth;
            ctx.fillStyle = "#eee4d0"; ctx.fillRect(-w / 2, -58, w, 5);
            ctx.fillStyle = ratio > .35 ? "#66794b" : "#a7473f"; ctx.fillRect(-w / 2, -58, w * ratio, 5);
            ctx.strokeStyle = "#29291f"; ctx.lineWidth = 1; ctx.strokeRect(-w / 2, -58, w, 5);
        }
        if (this.type === "commissioner") { ctx.fillStyle = "#3b3028"; ctx.font = "bold 7px monospace"; ctx.textAlign = "center"; ctx.fillText("COMMISSIONER", 0, -66); }
        ctx.restore();
    }
}

export class TurtleHorde {
    constructor() { this.enemies = []; }
    spawn(type, x, y, seed) { const enemy = new TurtleEnemy(type, x, y, seed); this.enemies.push(enemy); return enemy; }
    update(delta, player, time) { for (const enemy of this.enemies) enemy.update(delta, player, time); this.enemies = this.enemies.filter(enemy => enemy.alive); }
    draw(ctx, time, playerHeight) { for (const enemy of [...this.enemies].sort((a, b) => a.y - b.y)) enemy.draw(ctx, time, playerHeight); }
    get livingCount() { return this.enemies.length; }
}
