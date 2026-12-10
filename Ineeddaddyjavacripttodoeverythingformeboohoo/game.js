import { Input } from "./input.js";
import { TurtleHorde } from "./turtle-enemies.js";

const RUN_ANIMATION_SPEED = 3.6;

const WORLD = {
    width: 4200,
    height: 2800
};

export class Game {
    constructor(canvas, johnRenderer) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d", { alpha: false });

        this.johnRenderer = johnRenderer;
        this.input = new Input();

        this.width = 0;
        this.height = 0;
        this.dpr = 1;

        this.world = { ...WORLD };
        this.worldAssets = [];
        this.camera = { x: 0, y: 0 };

        this.lastTime = 0;
        this.running = false;
        this.elapsed = 0;

        this.player = {
            x: WORLD.width / 2,
            y: WORLD.height / 2,
            speed: 230,
            height: 160,
            direction: 1,
            isMoving: false
        };

        this.turtleHorde = new TurtleHorde();
        this.turtleHorde.spawnOpeningLineup(this.player);

        this.resize();

        window.addEventListener("resize", () => {
            this.resize();
        });
    }

    resize() {
        const rect = this.canvas.getBoundingClientRect();

        this.width = rect.width;
        this.height = rect.height;

        this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);

        this.canvas.width = Math.round(this.width * this.dpr);
        this.canvas.height = Math.round(this.height * this.dpr);

        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

        this.player.height = Math.min(
            this.height * .32,
            this.width * .18,
            190
        );

        this.updateCamera(true);
    }

    start() {
        if (this.running) return;

        this.running = true;
        this.lastTime = 0;

        requestAnimationFrame(time => this.loop(time));
    }

    loop(time) {
        if (!this.running) return;

        const delta = this.lastTime
            ? Math.min((time - this.lastTime) / 1000, .05)
            : 0;

        this.lastTime = time;
        this.elapsed += delta;

        this.update(delta);
        this.draw();

        requestAnimationFrame(next => this.loop(next));
    }

    update(delta) {
        const movement = this.input.getMovement();

        this.player.isMoving = Math.hypot(movement.x, movement.y) > .05;

        this.player.x += movement.x * this.player.speed * delta;
        this.player.y += movement.y * this.player.speed * delta;

        if (Math.abs(movement.x) > .05) {
            this.player.direction = movement.x > 0 ? 1 : -1;
        }

        const halfWidth = this.player.height *
            this.johnRenderer.bounds.width /
            this.johnRenderer.bounds.height / 2;

        const halfHeight = this.player.height / 2;

        this.player.x = Math.max(
            halfWidth,
            Math.min(this.world.width - halfWidth, this.player.x)
        );

        this.player.y = Math.max(
            halfHeight,
            Math.min(this.world.height - halfHeight, this.player.y)
        );

        this.turtleHorde.update(delta, this.player, this.elapsed);
        this.updateCamera(false, delta);
    }

    updateCamera(snap = false, delta = .016) {
        const targetX = this.player.x - this.width / 2;
        const targetY = this.player.y - this.height / 2;

        const maxX = Math.max(0, this.world.width - this.width);
        const maxY = Math.max(0, this.world.height - this.height);

        const clampedX = Math.max(0, Math.min(maxX, targetX));
        const clampedY = Math.max(0, Math.min(maxY, targetY));

        if (snap) {
            this.camera.x = clampedX;
            this.camera.y = clampedY;
            return;
        }

        const smoothing = 1 - Math.exp(-8 * delta);

        this.camera.x += (clampedX - this.camera.x) * smoothing;
        this.camera.y += (clampedY - this.camera.y) * smoothing;
    }

    draw() {
        const ctx = this.ctx;

        ctx.clearRect(0, 0, this.width, this.height);

        ctx.fillStyle = "#f5efde";
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.save();
        ctx.translate(-this.camera.x, -this.camera.y);

        this.drawWorld(ctx);
        this.turtleHorde.draw(ctx, this.elapsed, this.player.height);
        this.drawPlayer(ctx);

        ctx.restore();

        this.drawMinimap();
    }

    drawWorld(ctx) {
        const assets = [...this.worldAssets].sort((a, b) => a.layer - b.layer);

        for (const placement of assets) {
            const motion = placement.motion || {};
            const phase = motion.phase ?? 0;

            const offsetX =
                Math.sin(this.elapsed * (motion.frequencyX ?? .7) + phase) *
                (motion.amplitudeX ?? 0);

            const offsetY =
                Math.sin(this.elapsed * (motion.frequencyY ?? .9) + phase) *
                (motion.amplitudeY ?? 0);

            const rotationOffset =
                Math.sin(this.elapsed * (motion.frequencyRotation ?? .6) + phase) *
                (motion.rotationAmplitude ?? 0);

            placement.renderer.draw(ctx, {
                x: placement.x + offsetX,
                y: placement.y + offsetY,
                height: placement.height,
                time: this.elapsed,
                facing: placement.facing,
                rotation: placement.rotation + rotationOffset,
                mode: "idle"
            });
        }
    }

    drawPlayer(ctx) {
        const mode = this.player.isMoving ? "walk" : "idle";

        const animationTime = mode === "walk"
            ? this.elapsed * RUN_ANIMATION_SPEED
            : this.elapsed;

        const idleBob = mode === "idle"
            ? Math.sin(this.elapsed * 3.2) * 2
            : 0;

        const idleTilt = mode === "idle"
            ? Math.sin(this.elapsed * 2.1) * .018
            : 0;

        this.johnRenderer.draw(ctx, {
            x: this.player.x,
            y: this.player.y + idleBob,
            height: this.player.height,
            time: animationTime,
            facing: -this.player.direction,
            rotation: idleTilt,
            mode
        });
    }

    drawMinimap() {
        const ctx = this.ctx;

        const diameter = 128;
        const radius = diameter / 2;
        const margin = 18;

        const centerX = this.width - radius - margin;
        const centerY = radius + margin;

        const playerX = centerX +
            (this.player.x / this.world.width - .5) * diameter;

        const playerY = centerY +
            (this.player.y / this.world.height - .5) * diameter;

        ctx.save();

        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.clip();

        ctx.fillStyle = "#d8d2b9";
        ctx.fillRect(
            centerX - radius,
            centerY - radius,
            diameter,
            diameter
        );

        const faceCenterX = -.27;
        const faceCenterY = -.28;
        const faceWidth = .36;
        const faceHeight = .34;
        const portraitWidth = 22;
        const scale = portraitWidth / faceWidth;
        const portraitHeight = scale * this.johnRenderer.bounds.height;

        const facing = -this.player.direction;
        const directionSign = facing < 0 ? -1 : 1;

        const drawX = playerX -
            (faceCenterX - this.johnRenderer.bounds.centerX) *
            scale * directionSign;

        const drawY = playerY -
            (faceCenterY - this.johnRenderer.bounds.centerY) * scale;

        ctx.save();

        ctx.beginPath();
        ctx.rect(
            playerX - portraitWidth / 2,
            playerY - faceHeight * scale / 2,
            portraitWidth,
            faceHeight * scale
        );
        ctx.clip();

        this.johnRenderer.draw(ctx, {
            x: drawX,
            y: drawY,
            height: portraitHeight,
            time: 0,
            facing,
            rotation: 0,
            mode: "idle"
        });

        ctx.restore();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.strokeStyle = "#53604b";
        ctx.lineWidth = 2;
        ctx.stroke();
    }
}