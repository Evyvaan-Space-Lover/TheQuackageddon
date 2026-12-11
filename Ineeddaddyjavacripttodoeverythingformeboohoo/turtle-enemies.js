import { moveCircle } from "./collisions.js";

const TAU = Math.PI * 2;

export const TURTLE_TYPES = {
    infantry: { name: "INFANTRY", size: .46, speed: 54, health: 3, stop: 58, gait: 8, weave: .2, damage: 7, shell: "#84945c", shade: "#b0bd7c", skin: "#a9ad75", detail: "#48513a", ripple: .055, reward: 3 },
    tank: { name: "THE TANK", size: .68, speed: 28, health: 12, stop: 78, gait: 4, weave: .06, damage: 13, reward: 7, shell: "#68715e", shade: "#a1a988", skin: "#92977e", detail: "#373e35", ripple: .105 },
    courier: { name: "COURIER", size: .39, speed: 108, health: 2, stop: 48, gait: 12, weave: .52, damage: 5, shell: "#bd8748", shade: "#e6bd72", skin: "#d1ac70", detail: "#62472d", ripple: .09, reward: 4 },
    resonator: { name: "RESONATOR", size: .54, speed: 42, health: 5, stop: 148, gait: 6, weave: .14, damage: 9, shell: "#80708f", shade: "#b09bc0", skin: "#b4a0b9", detail: "#51425e", ripple: .08, reward: 5 },
    commissioner: { name: "THE COMMISSIONER", size: .92, speed: 22, health: 40, stop: 102, gait: 3, weave: .05, damage: 18, shell: "#9b4f48", shade: "#ca7770", skin: "#c68c79", detail: "#572f31", ripple: .12, reward: 25 }
};

function blob(ctx, x, y, rx, ry, phase, ripple, fill, stroke, width = 2) {
    ctx.beginPath();
    for (let i = 0; i <= 32; i++) {
        const a = i / 32 * TAU;
        const wobble = 1 + ripple * Math.sin(a * 3 + phase) + ripple * .35 * Math.cos(a * 5 - phase)
            + .035 * Math.sin(a * 7 + phase * 1.7);
        const px = Math.cos(a) * wobble, py = Math.sin(a) * (1 + ripple * .7 * Math.sin(a * 2 - phase) + .026 * Math.cos(a * 6 + phase));
        if (!i) ctx.moveTo(x + px * rx, y + py * ry);
        else ctx.lineTo(x + px * rx, y + py * ry);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); }
}

function line(ctx, x1, y1, x2, y2, amp, phase, time = 0, width = 1.5) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    ctx.beginPath();
    for (let i = 0; i <= 18; i++) {
        const t = i / 18, wave = Math.sin(t * Math.PI * 2 + phase + time) * amp
            + Math.sin(t * Math.PI * 5 + phase * 1.9 + time * .35) * amp * .28;
        const x = x1 + dx * t - dy / len * wave, y = y1 + dy * t + dx / len * wave;
        if (!i) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
}

function drawFoot(ctx, x, y, phase, time, gait, config) {
    const step = Math.sin(time * config.gait + phase) * gait;
    const lift = Math.max(0, Math.cos(time * config.gait + phase)) * gait * .55;
    ctx.save();
    ctx.translate(x + step * .55, y - lift);
    ctx.rotate(Math.sin(time * config.gait + phase) * .22);
    blob(ctx, 0, 0, 10, 7, phase, .1, config.skin, "#37382c", 2);
    line(ctx, -4, 1, 5, 1, .7, phase, time, 1);
    ctx.restore();
}

function drawShell(ctx, phase, time, c, stride) {
    const rock = Math.sin(time * c.gait * .5 + phase) * (stride ? .035 : .012);
    ctx.save();
    ctx.rotate(rock);
    blob(ctx, -8, -5, 37, 29, phase + time * .12, c.ripple + .025, c.shell, "#292d25", 3);
    blob(ctx, -8, -8, 29, 22, phase + .6 + time * .12, c.ripple * .45 + .02, c.shade, c.detail, 1.8);
    ctx.strokeStyle = c.detail; ctx.lineWidth = 1.45;
    line(ctx, -29, -8, -8, -25, 1.7, phase, time * .2);
    line(ctx, -8, -25, 18, -19, 1.4, phase + 1, time * .2);
    line(ctx, 18, -19, 25, 5, 1.6, phase + 2, time * .2);
    line(ctx, 25, 5, 5, 22, 1.5, phase + 3, time * .2);
    line(ctx, 5, 22, -22, 16, 1.7, phase + 4, time * .2);
    line(ctx, -22, 16, -29, -8, 1.4, phase + 5, time * .2);
    ctx.save(); ctx.globalAlpha *= .55;
    blob(ctx, -7, -4, 40, 31, phase + 1.3, .16, null, "#292d25", 1.3);
    line(ctx, -18, 8, -10, 4, 1.8, phase + 2.4, time * .1, 1);
    line(ctx, 2, -15, 11, -18, 1.5, phase + 3.8, time * .1, 1);
    line(ctx, 13, 10, 21, 6, 1.4, phase + 5.2, time * .1, 1);
    ctx.restore();
    blob(ctx, -4, -2, 10, 9, phase, .035, null, c.detail, 1.3);
    blob(ctx, -22, -3, 7, 7, phase + 1, .03, null, c.detail, 1.2);
    blob(ctx, 16, -4, 7, 8, phase + 2, .03, null, c.detail, 1.2);
    ctx.restore();
}

function drawHead(ctx, enemy, time, bob) {
    const c = enemy.config, blink = Math.sin(time * .83 + enemy.phase * 2.1) > .994;
    const nod = Math.sin(time * (enemy.moving ? 7 : 2.2) + enemy.phase) * (enemy.moving ? 2.2 : .8);
    ctx.save();
    ctx.translate(0, bob + nod);
    ctx.rotate(Math.sin(time * 2.7 + enemy.phase) * .045);
    blob(ctx, 35, -4, 17, 13, enemy.phase, .045, c.skin, "#37382c", 2.4);
    blob(ctx, 43, -12, 4.8, 5, enemy.phase, .02, "#fff9df", "#27271f", 1.3);
    if (!blink) blob(ctx, 44.5, -12, 2, 2.5, enemy.phase, .01, "#27271f", null);
    else { ctx.strokeStyle = "#27271f"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(40,-12); ctx.lineTo(47,-12); ctx.stroke(); }
    blob(ctx, 51, -1, 6, 4, enemy.phase, .02, "#d9a64e", "#5a4430", 1.2);
    line(ctx, 42, 5, 50, 3, .6, enemy.phase, time * .3, 1.3);
    ctx.restore();
}

function drawType(ctx, enemy, time, gait) {
    const { type, config: c, phase } = enemy;
    if (type === "infantry") {
        ctx.save(); ctx.translate(20, 12 + Math.sin(time * c.gait + phase) * gait * .4);
        ctx.rotate(Math.sin(time * c.gait + phase) * .1);
        ctx.fillStyle = "#a7473f"; ctx.strokeStyle = "#37382c"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-4,-2); ctx.lineTo(4,-2); ctx.lineTo(2,10); ctx.lineTo(-1,8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    } else if (type === "tank") {
        blob(ctx, -10, -2, 38, 29, phase + .4, .12, null, "#353d34", 3);
        blob(ctx, -10, -2, 32, 24, phase + .7, .07, null, c.shade, 2);
        for (let i = 0; i < 3; i++) line(ctx, -28 + i * 18, -13, -20 + i * 18, -20, 1.2, phase + i, time * .18);
    } else if (type === "courier") {
        ctx.save(); ctx.globalAlpha *= .7; ctx.strokeStyle = c.detail; ctx.lineWidth = 2;
        line(ctx, -55, -7, -37, -7, 2.5, phase, time * 2);
        line(ctx, -53, 5, -39, 5, 1.8, phase + 2, time * 2); ctx.restore();
    } else if (type === "resonator") {
        const pulse = 1 + Math.sin(time * 4 + phase) * .12;
        ctx.save(); ctx.strokeStyle = "#78638d"; ctx.lineWidth = 2; ctx.globalAlpha *= .4;
        for (let i = 0; i < 3; i++) { const r = (31 + i * 8) * pulse; ctx.beginPath(); ctx.ellipse(43, -7, r * .45, r, 0, -1.15, 1.15); ctx.stroke(); }
        ctx.restore();
        const antenna = Math.sin(time * 4 + phase) * 3;
        line(ctx, -2, -28, 3, -43 + antenna, 1.2, phase, time, 1.8);
        blob(ctx, 3, -45 + antenna, 5, 5, phase, .04, "#d9c2e3", c.detail, 1.8);
    } else if (type === "commissioner") {
        const nod = Math.sin(time * 2.5 + phase) * 1.5;
        ctx.save(); ctx.translate(0, nod); ctx.fillStyle = "#e0bb72"; ctx.strokeStyle = "#372b27"; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(25,-19); ctx.lineTo(25,-34); ctx.lineTo(32,-28); ctx.lineTo(39,-41); ctx.lineTo(45,-28); ctx.lineTo(52,-34); ctx.lineTo(51,-18); ctx.closePath(); ctx.fill(); ctx.stroke();
        blob(ctx, 38, 10, 7, 7, phase, .04, "#e1bd70", "#4e352a", 1.8);
        blob(ctx, 38, 10, 2.5, 2.5, phase, .02, "#9b4f48", null); ctx.restore();
    }
}

export class TurtleEnemy {
    constructor(type, x, y, seed = Math.random() * TAU) {
        if (!TURTLE_TYPES[type]) throw new Error("Unknown turtle type: " + type);
        this.type = type; this.config = TURTLE_TYPES[type]; this.x = x; this.y = y; this.phase = seed;
        this.angle = 0; this.health = this.config.health; this.maxHealth = this.health;
        this.alive = true; this.moving = true; this.attackCooldown = .4 + Math.random() * .8;
        this.step = 0; this.hitFlash = 0;
    }

    getCollisionRadius(playerHeight = 145) {
        return 40 * playerHeight * this.config.size / 80;
    }

    update(delta, player, time, solidObjects = [], otherEnemies = []) {
        if (!this.alive) return;
        this.attackCooldown = Math.max(0, this.attackCooldown - delta);
        this.hitFlash = Math.max(0, this.hitFlash - delta);
        const dx = player.x - this.x, dy = player.y - this.y, distance = Math.hypot(dx, dy) || 1;
        this.angle = Math.atan2(dy, dx);
        const contactDistance = this.getCollisionRadius(player.height) + player.height * .28;
        this.moving = distance > Math.max(this.config.stop, contactDistance);
        if (this.moving) {
            const sway = Math.sin(time * 2.2 + this.phase) * this.config.weave;
            const vx = Math.cos(this.angle) - Math.sin(this.angle) * sway;
            const vy = Math.sin(this.angle) + Math.cos(this.angle) * sway;
            const length = Math.hypot(vx, vy) || 1;
            const blockers = [
                ...solidObjects,
                { type: "circle", x: player.x, y: player.y, radius: player.height * .28 },
                ...otherEnemies.map(enemy => ({ type: "circle", x: enemy.x, y: enemy.y, radius: enemy.getCollisionRadius(player.height) }))
            ];
            moveCircle(this, vx / length * this.config.speed * delta, vy / length * this.config.speed * delta, this.getCollisionRadius(player.height), blockers);
            this.step += delta * this.config.gait;
        }
    }

    takeDamage(amount = 1) {
        if (!this.alive) return false;
        this.health = Math.max(0, this.health - amount); this.hitFlash = .12;
        if (!this.health) this.alive = false;
        return !this.alive;
    }

    draw(ctx, time, playerHeight = 150) {
        if (!this.alive) return;
        const c = this.config, scale = playerHeight * c.size / 80;
        const stride = this.moving ? 1 : .12, gait = this.moving ? 5.2 : .45;
        const phase = this.step * 2.2 + this.phase;
        const bob = Math.sin(phase * .5) * (this.moving ? 2.4 : .65);
        const rock = Math.sin(phase) * (this.moving ? .055 : .018);
        ctx.save();
        ctx.translate(this.x, this.y + bob * scale);
        ctx.save(); ctx.scale(scale, scale);
        ctx.fillStyle = "#2d3527"; ctx.globalAlpha = .17;
        ctx.beginPath(); ctx.ellipse(0, 24, 48, 15, 0, 0, TAU); ctx.fill(); ctx.restore();
        ctx.rotate(this.angle + Math.sin(time * 2 + this.phase) * .012);
        ctx.scale(scale, scale);
        // legs are drawn first so the shell actually sits on them
        drawFoot(ctx, -29, -17, phase, time, gait, c);
        drawFoot(ctx, 9, -18, phase + Math.PI, time, gait, c);
        drawFoot(ctx, -29, 17, phase + Math.PI, time, gait, c);
        drawFoot(ctx, 9, 18, phase, time, gait, c);
        ctx.save(); ctx.rotate(rock);
        blob(ctx, -5, 1, 43, 22, this.phase, .05, c.skin, "#37382c", 2.4);
        blob(ctx, -43, 1, 8, 6, phase, .06, c.skin, "#37382c", 1.8);
        drawShell(ctx, this.phase, time, c, stride);
        ctx.restore();
        drawHead(ctx, this, time, bob * .35);
        drawType(ctx, this, time, gait);
        if (this.hitFlash > 0) { ctx.globalAlpha = .75; blob(ctx, -8, -5, 38, 30, phase, .02, "#fff3c7", null); }
        if (this.maxHealth > 3) {
            const w = this.type === "commissioner" ? 58 : 36, ratio = this.health / this.maxHealth;
            ctx.fillStyle = "#eee4d0"; ctx.fillRect(-w / 2, -61, w, 5);
            ctx.fillStyle = ratio > .35 ? "#66794b" : "#a7473f"; ctx.fillRect(-w / 2, -61, w * ratio, 5);
            ctx.strokeStyle = "#29291f"; ctx.lineWidth = 1; ctx.strokeRect(-w / 2, -61, w, 5);
        }
        if (this.type === "commissioner") {
            ctx.fillStyle = "#3b3028"; ctx.font = "bold 7px monospace"; ctx.textAlign = "center"; ctx.fillText("COMMISSIONER", 0, -68);
        }
        ctx.restore();
    }
}

export class TurtleHorde {
    constructor() { this.enemies = []; }
    spawn(type, x, y, seed) { const enemy = new TurtleEnemy(type, x, y, seed); this.enemies.push(enemy); return enemy; }
    update(delta, player, time, solidObjects = [], playerHeight = 145) {
        const target = player.height === playerHeight ? player : { ...player, height: playerHeight };
        for (const enemy of this.enemies) enemy.update(delta, target, time, solidObjects, this.enemies.filter(other => other !== enemy));
        this.enemies = this.enemies.filter(enemy => enemy.alive);
    }
    draw(ctx, time, playerHeight) { for (const enemy of [...this.enemies].sort((a, b) => a.y - b.y)) enemy.draw(ctx, time, playerHeight); }
    get livingCount() { return this.enemies.length; }
}
