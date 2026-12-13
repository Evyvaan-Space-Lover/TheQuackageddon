import { Input } from "./input.js";
import { TurtleHorde, TURTLE_TYPES } from "./turtle-enemies.js";
import { canOccupyCircle, moveCircle } from "./collisions.js";
import { createLunaShopkeeper } from "./luna-shop.js";
import { GameAudio } from "./audio.js";

const DEFAULT_WORLD = { width: 3000, height: 2100 };
const SHOP_STOCK = [
    { key: "quack", title: "LOUDER QUACK", desc: "Your attacks hit harder.", cost: 12, max: 8 },
    { key: "speed", title: "FASTER FEET", desc: "Move around the pond faster.", cost: 10, max: 8 },
    { key: "heart", title: "EXTRA HEART", desc: "Raise your maximum health and mend a little.", cost: 15, max: 6 },
    { key: "feather", title: "DOWNY COAT", desc: "Take less damage.", cost: 16, max: 6 },
    { key: "tea", title: "POND-MINT TEA", desc: "A warm cup restores 35 health.", cost: 9, max: 10 },
    { key: "charm", title: "SHELL LUCK CHARM", desc: "Find 2 extra shells for every turtle defeated.", cost: 20, max: 8 }
];



const LUNA_TALKS = [
    "Meow",
    "do you hate it when people pretend to be tuff? just be yourself",
    "i learnt a word from the ducks the other day. 'Quack'",
    "waddle waddle motherducker",
    "meow but in a french accent",
    "meow but in a moroccan accent",
    "meow but in a New Zealand accent",
    "meow but in a meow accent",
    "meow but in a brainrotted way",
    "shimmy shimmy yay, shimmy ya shimm ya"
];







export class Game {
    constructor(canvas, johnRenderer, worldAssets = [], world = DEFAULT_WORLD, story = {}) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d", { alpha: false });
        this.johnRenderer = johnRenderer;
        this.input = new Input();
        this.worldAssets = worldAssets;
        this.world = { ...DEFAULT_WORLD, ...world };
        this.camera = { x: 0, y: 0 };
        this.player = {
            x: this.world.width / 2, y: this.world.height / 2,
            speed: 230, height: 145, faceX: 1, faceY: 0,
            moving: false, hp: 100, maxHp: 100,
            invulnerable: 0, damageReduction: 0, shellBonus: 0
        };
        this.horde = new TurtleHorde();
        this.story = story;
        this.wave = 0;
        this.coins = 0;
        this.phase = "chronicle";
        this.upgrades = { quack: 0, speed: 0, heart: 0, feather: 0, tea: 0, charm: 0 };
        this.attackDamage = 1;
        this.detail = 96;
        this.audio = new GameAudio();
        this.spawnQueue = [];
        this.spawnTimer = 0;
        this.attackTimer = 0;
        this.attackFlash = 0;
        this.lastTime = 0;
        this.elapsed = 0;
        this.running = false;
        this.width = 1;
        this.height = 1;
        this.dpr = 1;

        this.solidAssets = worldAssets.filter(item => item.collider).map(item => {
            const { type, scaleX, scaleY } = item.collider;
            if (type !== "ellipse" || !Number.isFinite(scaleX) || scaleX <= 0 || !Number.isFinite(scaleY) || scaleY <= 0) {
                throw new Error(`Invalid collider for pond asset: ${item.asset}`);
            }
            return {
                item,
                radiusX: item.renderer.bounds.width / item.renderer.bounds.height * item.height * scaleX / 2,
                radiusY: item.height * scaleY / 2
            };
        });



      

        this.shopTalkIndex = 0;
        this.ui = Object.fromEntries([
            "hud", "wave-readout", "health-fill", "health-text",
            "coin-readout", "screen", "screen-kicker", "screen-title",
            "screen-copy", "screen-extra", "screen-actions",
            "loading-screen", "error-screen", "error-message"
        ].map(id => [id, document.getElementById(id)]));

        this.resize();
        window.addEventListener("resize", () => this.resize());
        this.showChronicle();
    }

    getSolidObjects() {
        return this.solidAssets.map(({ item, radiusX, radiusY }) => {
            const motion = item.motion || {};
            const phase = motion.phase || 0;
            const sway = Math.sin(this.elapsed * (motion.frequency || .8) + phase);
            const pulse = 1 + Math.sin(this.elapsed * (motion.frequencyY || 1.1) + phase) * (motion.scale || 0);
            return {
                type: "ellipse",
                x: item.x + sway * (motion.x || 0),
                y: item.y + Math.sin(this.elapsed * (motion.frequencyY || 1.1) + phase) * (motion.y || 0),
                radiusX: radiusX * pulse,
                radiusY: radiusY * pulse,
                rotation: (item.rotation || 0) + sway * (motion.rotation || 0)
            };
        });
    }

    resize() {
        const rect = this.canvas.getBoundingClientRect();
        this.width = Math.max(1, rect.width);
        this.height = Math.max(1, rect.height);
        this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        this.canvas.width = Math.round(this.width * this.dpr);
        this.canvas.height = Math.round(this.height * this.dpr);
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.player.height = Math.min(this.height * .24, this.width * .34, 170);
        this.updateCamera(true);
    }

    start() {
        if (this.running) return;
        this.running = true;
        this.ui["loading-screen"].hidden = true;
        requestAnimationFrame(time => this.loop(time));
    }




  
    loop(time) {
        if (!this.running) return;
        const delta = this.lastTime ? Math.min((time - this.lastTime) / 1000, .05) : 0;
        this.lastTime = time;
        this.elapsed += delta;
        this.update(delta);
        this.draw();
        requestAnimationFrame(next => this.loop(next));
    }






  
    update(delta) {
        if (this.phase !== "wave") return;

        const move = this.input.getMovement();
        this.player.moving = Math.hypot(move.x, move.y) > .05;
        const solidObjects = this.getSolidObjects();

        if (this.player.moving) {
            this.player.faceX = move.x;
            this.player.faceY = move.y;
            const blockers = [
                ...solidObjects,
                ...this.horde.enemies.map(enemy => ({
                    type: "circle", x: enemy.x, y: enemy.y,
                    radius: enemy.getCollisionRadius(this.player.height)
                }))
            ];
            moveCircle(
                this.player,
                move.x * this.player.speed * delta,
                move.y * this.player.speed * delta,
                this.player.height * .28,
                blockers
            );
        }

        const halfW = this.player.height * this.johnRenderer.bounds.width / this.johnRenderer.bounds.height / 2;
        const halfH = this.player.height / 2;
        this.player.x = Math.max(halfW, Math.min(this.world.width - halfW, this.player.x));
        this.player.y = Math.max(halfH, Math.min(this.world.height - halfH, this.player.y));

        this.player.invulnerable = Math.max(0, this.player.invulnerable - delta);
        this.attackTimer = Math.max(0, this.attackTimer - delta);
        this.attackFlash = Math.max(0, this.attackFlash - delta);

        if (this.input.isActionDown("attack") && this.attackTimer <= 0) this.attack();

        this.spawnTimer -= delta;
        if (this.spawnQueue.length && this.spawnTimer <= 0) {
            this.spawnEnemy(this.spawnQueue.shift());
            this.spawnTimer = Math.max(.48, .72 - this.wave * .01);
        }

        this.horde.update(delta, this.player, this.elapsed, solidObjects, this.player.height);

        for (const enemy of this.horde.enemies) {
            const distance = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y);
            const reach = Math.max(
                enemy.config.stop + 42,
                enemy.getCollisionRadius(this.player.height) + this.player.height * .28 + 42
            );
            if (distance <= reach && enemy.attackCooldown <= 0) {
                enemy.attackCooldown = .95;
                this.hurtPlayer(enemy.config.damage);
            }
        }

        this.updateCamera(false, delta);
        this.updateHUD();
        if (!this.spawnQueue.length && !this.horde.livingCount) this.finishWave();
    }

    attack() {
        this.attackTimer = .42;
        this.attackFlash = .22;

        for (const enemy of [...this.horde.enemies]) {
            const dx = enemy.x - this.player.x;
            const dy = enemy.y - this.player.y;
            const distance = Math.hypot(dx, dy) || 1;
            const facing = (dx * this.player.faceX + dy * this.player.faceY) / distance;
            if (distance > 155 || facing < -.12) continue;
            if (enemy.takeDamage(this.attackDamage)) {
                this.coins += enemy.config.reward + this.player.shellBonus;
            }
        }

        this.horde.enemies = this.horde.enemies.filter(enemy => enemy.alive);
        this.updateHUD();
    }





  
    hurtPlayer(amount) {
        if (this.player.invulnerable > 0 || this.phase !== "wave") return;
        const damage = Math.max(1, Math.ceil(amount * (1 - this.player.damageReduction)));
        this.player.hp = Math.max(0, this.player.hp - damage);
        this.player.invulnerable = .65;
        if (!this.player.hp) this.showGameOver();
    }

    makeWave() {
        const count = Math.min(6 + this.wave * 2, 42);
        const queue = [];

        for (let i = 0; i < count; i++) {
            let type = "infantry";
            if (this.wave >= 2 && i % 4 === 1) type = "courier";
            if (this.wave >= 3 && i % 6 === 3) type = "resonator";
            if (this.wave >= 4 && i % 7 === 5) type = "tank";
            if (this.wave % 5 === 0 && i === count - 1) type = "commissioner";
            queue.push(type);
        }
        return queue;
    }

    startWave() {
        this.input.reset();
        this.audio.startMusic();
        this.wave++;
        this.phase = "wave";
        this.horde = new TurtleHorde();
        this.spawnQueue = this.makeWave();
        this.spawnTimer = .25;
        this.attackTimer = 0;
        this.ui.screen.hidden = true;
        this.ui.hud.hidden = false;
        this.updateHUD();
    }

    spawnEnemy(type) {
        const baseAngle = (this.wave * .71 + this.horde.enemies.length * 2.4 + Math.random() * .6) % (Math.PI * 2);
        let x = this.player.x;
        let y = this.player.y;
        const radius = 40 * this.player.height * TURTLE_TYPES[type].size / 80;
        const occupied = [
            ...this.getSolidObjects(),
            ...this.horde.enemies.map(enemy => ({
                type: "circle", x: enemy.x, y: enemy.y,
                radius: enemy.getCollisionRadius(this.player.height)
            })),
            { type: "circle", x: this.player.x, y: this.player.y, radius: this.player.height * .28 }
        ];

        let found = false;
        for (let ring = 0; ring < 4 && !found; ring++) {
            for (let attempt = 0; attempt < 36; attempt++) {
                const angle = baseAngle + attempt * 2.399;
                const distance = 510 + ring * 180 + attempt % 3 * 45;
                x = Math.max(radius + 8, Math.min(this.world.width - radius - 8, this.player.x + Math.cos(angle) * distance));
                y = Math.max(radius + 8, Math.min(this.world.height - radius - 8, this.player.y + Math.sin(angle) * distance));
                if (canOccupyCircle(x, y, radius, occupied)) {
                    found = true;
                    break;
                }
            }
        }






      
        if (!found) {
            const spacing = Math.max(80, radius * 2 + 12);
            for (let scanY = spacing; scanY < this.world.height && !found; scanY += spacing) {
                for (let scanX = spacing; scanX < this.world.width; scanX += spacing) {
                    if (!canOccupyCircle(scanX, scanY, radius, occupied)) continue;
                    x = scanX;
                    y = scanY;
                    found = true;
                    break;
                }
            }
        }

        if (!found) throw new Error(`Unable to find a safe place to spawn a ${type}.`);

        const enemy = this.horde.spawn(type, x, y, this.wave * 1.13 + this.horde.enemies.length);
        const pressure = this.wave - 1;
        const speedScale = 1 + Math.min(pressure * .018, .45);
        const healthScale = 1 + Math.min(pressure * .045, 2);
        const damageScale = 1 + Math.min(pressure * .025, .75);

        enemy.config = {
            ...enemy.config,
            speed: enemy.config.speed * speedScale,
            damage: Math.ceil(enemy.config.damage * damageScale)
        };
        enemy.health = Math.ceil(enemy.health * healthScale);
        enemy.maxHealth = enemy.health;
    }

    finishWave() {
        if (this.phase !== "wave") return;
        this.phase = "menu";
        const reward = 8 + this.wave * 2;
        this.coins += reward;
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 12);
        this.ui.hud.hidden = true;
        this.showMenu(reward);
    }

    addButton(label, action, options = {}) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `choice-button${options.secondary ? " secondary" : ""}`;
        button.textContent = label;
        button.disabled = !!options.disabled;
        button.addEventListener("click", action);
        this.ui["screen-actions"].append(button);
        return button;
    }

    showScreen(kicker, title, paragraphs, className = "") {
        this.input.reset();
        this.ui.screen.className = `screen ${className}`.trim();
        this.ui["screen-kicker"].textContent = kicker;
        this.ui["screen-title"].textContent = title;

        const copy = this.ui["screen-copy"];
        copy.replaceChildren();
        for (const line of paragraphs) {
            const p = document.createElement("p");
            p.textContent = line;
            copy.append(p);
        }

        this.ui["screen-extra"].replaceChildren();
        this.ui["screen-actions"].replaceChildren();
        this.ui.screen.hidden = false;
    }

    showChronicle() {
        this.phase = "chronicle";
        const lines = Array.isArray(this.story.crawl)
            ? this.story.crawl
            : ["The Shell Regime has taken the Great Pond. John Duckinson is ready to make a very loud point."];

        this.showScreen(
            this.story.kicker || "A POND IN TURMOIL",
            this.story.title || "THE QUACKAGEDDON",
            lines,
            "crawl"
        );
        this.addButton("BEGIN THE REVOLUTION", () => this.startWave());
    }

    showMenu(reward = 0) {
        this.phase = "menu";
        this.showScreen(
            "THE POND IS QUIET. FOR NOW.",
            `WAVE ${String(this.wave).padStart(2, "0")} CLEARED`,
            [
                reward ? `You earned ${reward} pond shells for finishing the wave.` : "The next wave is ready when you are.",
                "Visit Luna's counter for an upgrade, or head straight back into the pond."
            ]
        );

        this.addButton("NEXT WAVE", () => this.startWave());
        this.addButton("VISIT THE CAT", () => this.showShop(), { secondary: true });

        const extra = this.ui["screen-extra"];
        extra.innerHTML = `<div class="detail-setting"><label for="detail-range">FOURIER CIRCLES / DETAIL</label><output id="detail-value">${this.detail} / 256</output><input id="detail-range" type="range" min="8" max="256" step="8" value="${this.detail}"></div>`;
        const slider = extra.querySelector("#detail-range");
        const output = extra.querySelector("#detail-value");
        slider.addEventListener("input", () => output.value = `${slider.value} / 256`);
        slider.addEventListener("change", () => {
            this.detail = Number(slider.value);
            this.johnRenderer.setDetail(this.detail);
            for (const item of this.worldAssets) item.renderer.setDetail(this.detail);
        });
    }

    showShop(view = "menu", dialogue = "Meow. \nTranslation: Wassup twin") {
        this.phase = "shop";
        this.showScreen("", "", [], "shop-screen");

        const layout = document.createElement("section");
        layout.className = "shop-layout";
        layout.setAttribute("aria-label", "Luna's pond shop");
        layout.append(createLunaShopkeeper());

        const panel = document.createElement("div");
        panel.className = "shop-dialogue";
        const message = document.createElement("p");
        message.className = "shop-message";
        message.textContent = dialogue;
        panel.append(message);

        const menu = document.createElement("div");
        menu.className = "shop-menu";
        const options = document.createElement("div");
        options.className = "shop-options";
        menu.append(options);

        const addOption = (label, action, settings = {}) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = `shop-option${settings.selected ? " is-selected" : ""}`;
            button.disabled = !!settings.disabled;
            button.setAttribute("aria-label", settings.ariaLabel || label);

            const text = document.createElement("span");
            text.className = "shop-option-label";
            text.textContent = label;
            button.append(text);

            if (settings.price) {
                const price = document.createElement("span");
                price.className = "shop-option-price";
                price.textContent = settings.price;
                button.append(price);
            }

            button.addEventListener("click", () => {
                this.audio.play("meow");
                action();
            });

            options.append(button);
            return button;
        };

        if (view === "menu") {
            addOption("BUY", () => this.showShop("stock", "Luna has six pond-tested upgrades. Choose one to purchase."));
            addOption("SELL", () => this.showShop("sell", "You have nothing to sell just yet."));
            addOption("TALK", () => {
                const line = LUNA_TALKS[this.shopTalkIndex];
                this.shopTalkIndex = (this.shopTalkIndex + 1) % LUNA_TALKS.length;
                this.showShop("talk", line);
            });
            addOption("EXIT", () => this.showMenu());
        } else if (view === "stock") {
            let hasSelectedOption = false;

            for (const item of SHOP_STOCK) {
                const level = this.upgrades[item.key] ?? 0;
                const cost = item.cost + level * 10;
                const soldOut = level >= item.max;
                const fullHealth = item.key === "tea" && this.player.hp >= this.player.maxHp;
                const disabled = soldOut || this.coins < cost || fullHealth;
                const selected = !hasSelectedOption && !disabled;
                hasSelectedOption ||= selected;

                const button = addOption(`${item.title} · ${level}/${item.max}`, () => this.buyUpgrade(item.key), {
                    selected,
                    disabled,
                    price: soldOut ? "SOLD OUT" : fullHealth ? "FULL HEALTH" : `${cost} SHELLS`,
                    ariaLabel: `${item.title}, level ${level} of ${item.max}. ${item.desc}`
                });

                button.title = item.desc;
                button.addEventListener("focus", () => message.textContent = item.desc);
                button.addEventListener("blur", () => message.textContent = dialogue);
            }

            addOption("BACK", () => this.showShop("menu"), { selected: !hasSelectedOption });
            addOption("EXIT", () => this.showMenu());
        } else if (view === "sell") {
            addOption("BACK", () => this.showShop("menu"), { selected: true });
            addOption("EXIT", () => this.showMenu());
        } else if (view === "talk") {
            addOption("TALK AGAIN", () => {
                const line = LUNA_TALKS[this.shopTalkIndex];
                this.shopTalkIndex = (this.shopTalkIndex + 1) % LUNA_TALKS.length;
                this.showShop("talk", line);
            }, { selected: true });
            addOption("BACK", () => this.showShop("menu"));
            addOption("EXIT", () => this.showMenu());
        }

        const footer = document.createElement("div");
        footer.className = "shop-status";
        const balance = document.createElement("span");
        balance.textContent = `${this.coins} SHELLS`;
        const wave = document.createElement("span");
        wave.textContent = `WAVE ${this.wave}`;
        footer.append(balance, wave);
        menu.append(footer);
        panel.append(menu);
        layout.append(panel);
        this.ui["screen-extra"].append(layout);
    }

    buyUpgrade(key) {
        const item = SHOP_STOCK.find(stockItem => stockItem.key === key);
        if (!item) throw new Error(`Unknown shop upgrade: ${key}`);

        const level = this.upgrades[key] ?? 0;
        const cost = item.cost + level * 10;
        if (level >= item.max || this.coins < cost || (key === "tea" && this.player.hp >= this.player.maxHp)) {
            this.showShop("stock", `You need ${cost} shells for ${item.title.toLowerCase()}.`);
            return;
        }

        this.coins -= cost;
        this.upgrades[key]++;

        if (key === "quack") this.attackDamage++;
        if (key === "speed") this.player.speed += 25;
        if (key === "heart") {
            this.player.maxHp += 25;
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 25);
        }
        if (key === "feather") this.player.damageReduction = Math.min(.48, this.player.damageReduction + .08);
        if (key === "tea") this.player.hp = Math.min(this.player.maxHp, this.player.hp + 35);
        if (key === "charm") this.player.shellBonus += 2;

        this.showShop("stock", `Luna packs up your ${item.title.toLowerCase()}. ${item.desc}`);
    }

    showGameOver() {
        this.phase = "over";
        this.ui.hud.hidden = true;
        this.showScreen(
            "THE SHELL REGIME GOT YOU",
            "POND'S CLOSED.",
            [`You made it to wave ${this.wave} and collected ${this.coins} pond shells.`]
        );
        this.addButton("START A NEW RUN?", () => this.resetRun());
    }

    resetRun() {
        this.wave = 0;
        this.coins = 0;
        this.upgrades = { quack: 0, speed: 0, heart: 0, feather: 0, tea: 0, charm: 0 };
        this.attackDamage = 1;
        this.player.speed = 230;
        this.player.maxHp = 100;
        this.player.hp = 100;
        this.player.damageReduction = 0;
        this.player.shellBonus = 0;
        this.player.x = this.world.width / 2;
        this.player.y = this.world.height / 2;
        this.horde = new TurtleHorde();
        this.spawnQueue = [];
        this.spawnTimer = 0;
        this.attackTimer = 0;
        this.attackFlash = 0;
        this.updateCamera(true);
        this.showChronicle();
    }

    updateHUD() {
        this.ui["wave-readout"].textContent = `WAVE ${String(this.wave).padStart(2, "0")}`;
        this.ui["health-fill"].style.width = `${this.player.hp / this.player.maxHp * 100}%`;
        this.ui["health-text"].textContent = `${this.player.hp} / ${this.player.maxHp}`;
        this.ui["coin-readout"].textContent = `${this.coins} POND SHELLS`;
    }

    updateCamera(snap = false, delta = .016) {
        const maxX = Math.max(0, this.world.width - this.width);
        const maxY = Math.max(0, this.world.height - this.height);
        const x = Math.max(0, Math.min(maxX, this.player.x - this.width / 2));
        const y = Math.max(0, Math.min(maxY, this.player.y - this.height / 2));

        if (snap) {
            this.camera.x = x;
            this.camera.y = y;
            return;
        }

        const smooth = 1 - Math.exp(-8 * delta);
        this.camera.x += (x - this.camera.x) * smooth;
        this.camera.y += (y - this.camera.y) * smooth;
    }

    draw() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.width, this.height);
        ctx.fillStyle = "#e7e5df";
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.save();
        ctx.translate(-this.camera.x, -this.camera.y);
        ctx.fillStyle = "#c5cfb2";
        ctx.fillRect(0, 0, this.world.width, this.world.height);

        const terrain = this.worldAssets.filter(item => (item.layer || 0) === 0);
        for (const item of terrain) this.drawAsset(ctx, item);

        this.drawGroundMarks(ctx);
        this.drawTrail(ctx);

        const foreground = this.worldAssets
            .filter(item => (item.layer || 0) > 0)
            .sort((a, b) => (a.layer || 0) - (b.layer || 0) || a.y - b.y);

        for (const item of foreground) this.drawAsset(ctx, item);

        this.horde.draw(ctx, this.elapsed, this.player.height);
        this.drawPlayer(ctx);

        ctx.strokeStyle = "#58684b";
        ctx.lineWidth = 8;
        ctx.strokeRect(0, 0, this.world.width, this.world.height);
        ctx.restore();
        this.drawMinimap();
    }

    drawAsset(ctx, item) {
        const m = item.motion || {};
        const phase = m.phase || 0;
        const sway = Math.sin(this.elapsed * (m.frequency || .8) + phase);
        const dx = sway * (m.x || 0);
        const dy = Math.sin(this.elapsed * (m.frequencyY || 1.1) + phase) * (m.y || 0);
        const turn = sway * (m.rotation || 0);
        const pulse = 1 + Math.sin(this.elapsed * (m.frequencyY || 1.1) + phase) * (m.scale || 0);

        item.renderer.draw(ctx, {
            x: item.x + dx,
            y: item.y + dy,
            height: item.height * pulse,
            time: this.elapsed,
            facing: item.facing || 1,
            rotation: (item.rotation || 0) + turn,
            mode: "idle"
        });

        if (item.asset === "DeepWater.json") this.drawWaterRipples(ctx, item);
    }

    drawGroundMarks(ctx) {
        ctx.save();
        ctx.strokeStyle = "#aab78c";
        ctx.globalAlpha = .45;
        ctx.lineWidth = 1.5;

        const startX = Math.floor(this.camera.x / 130) * 130;
        const startY = Math.floor(this.camera.y / 105) * 105;

        for (let x = startX; x < this.camera.x + this.width + 130; x += 130) {
            for (let y = startY; y < this.camera.y + this.height + 105; y += 105) {
                const seed = Math.sin(x * .013 + y * .021) * 2;
                ctx.beginPath();
                ctx.moveTo(x + seed, y);
                ctx.quadraticCurveTo(x + 5 + seed, y - 7, x + 9 + seed, y - 2);
                ctx.stroke();
            }
        }

        ctx.restore();
    }

    drawTrail(ctx) {
        ctx.save();
        ctx.strokeStyle = "#b4a98a";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        ctx.lineWidth = 95;
        ctx.globalAlpha = .8;
        ctx.beginPath();
        ctx.moveTo(350, 1550);
        ctx.bezierCurveTo(700, 1350, 680, 950, 1120, 1000);
        ctx.bezierCurveTo(1510, 1040, 1390, 1450, 1840, 1430);
        ctx.bezierCurveTo(2200, 1410, 2190, 850, 2680, 700);
        ctx.stroke();

        ctx.strokeStyle = "#d1c6a6";
        ctx.lineWidth = 3;
        ctx.globalAlpha = .55;
        ctx.setLineDash([12, 20]);
        ctx.stroke();

        ctx.restore();
    }

    drawWaterRipples(ctx, item) {
        const t = this.elapsed;
        ctx.save();
        ctx.strokeStyle = "#e8ead5";
        ctx.lineWidth = 2;

        for (let i = 0; i < 3; i++) {
            const phase = (t * 24 + i * 105) % 210;
            const radius = 12 + phase;
            ctx.globalAlpha = .3 * (1 - phase / 210);
            ctx.beginPath();
            ctx.ellipse(
                item.x + Math.sin(t * .55 + i) * item.height * .12,
                item.y + Math.cos(t * .43 + i * 2) * item.height * .1,
                radius * .72, radius * .28, -.2, 0, Math.PI * 2
            );
            ctx.stroke();
        }

        const pads = [
            { x: -.23, y: -.11, size: .075, angle: -.15 },
            { x: .2, y: -.26, size: .06, angle: .25 },
            { x: .28, y: .16, size: .07, angle: -.3 }
        ];

        for (const pad of pads) {
            const x = item.x + pad.x * item.height;
            const y = item.y + pad.y * item.height;
            const rx = pad.size * item.height;
            const ry = rx * .58;

            ctx.globalAlpha = .95;
            ctx.fillStyle = "#8ea36e";
            ctx.strokeStyle = "#526c4b";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(x, y, rx, ry, pad.angle, .12, Math.PI * 1.88);
            ctx.lineTo(x, y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.globalAlpha = .5;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x + rx * .35, y - ry * .18, x + rx * .78, y - ry * .36);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x - rx * .12, y + ry * .35, x - rx * .53, y + ry * .45);
            ctx.stroke();
        }

        ctx.restore();
    }

    drawPlayer(ctx) {
        const moving = this.player.moving;
        const mode = moving ? "walk" : "idle";
        const time = moving ? this.elapsed * 3.6 : this.elapsed;
        const blink = this.player.invulnerable > 0 && Math.floor(this.elapsed * 18) % 2 === 0;
        if (blink) return;

        this.johnRenderer.draw(ctx, {
            x: this.player.x,
            y: this.player.y + (moving ? 0 : Math.sin(this.elapsed * 3.2) * 2),
            height: this.player.height,
            time,
            facing: this.player.faceX < 0 ? 1 : -1,
            rotation: moving ? Math.sin(this.elapsed * 9) * .025 : Math.sin(this.elapsed * 2.1) * .018,
            mode
        });

        if (this.attackFlash > 0) {
            ctx.save();
            ctx.translate(this.player.x, this.player.y);
            ctx.rotate(Math.atan2(this.player.faceY, this.player.faceX));
            ctx.strokeStyle = "#f1c95a";
            ctx.lineWidth = 5;
            ctx.globalAlpha = this.attackFlash / .22;
            ctx.beginPath();
            ctx.arc(48, 0, 78, -.85, .85);
            ctx.stroke();
            ctx.restore();
        }
    }

    drawMinimap() {
        const ctx = this.ctx;
        const d = 94;
        const r = d / 2;
        const x = this.width - r - 15;
        const y = r + 64;

        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = "#d1d8ad";
        ctx.fillRect(x - r, y - r, d, d);

        const px = x + (this.player.x / this.world.width - .5) * d;
        const py = y + (this.player.y / this.world.height - .5) * d;
        this.johnRenderer.draw(ctx, {
            x: px, y: py, height: 27, time: 0,
            facing: this.player.faceX < 0 ? 1 : -1,
            mode: "idle"
        });

        ctx.restore();
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.strokeStyle = "#3d4a36";
        ctx.lineWidth = 2.5;
        ctx.stroke();
    }
}