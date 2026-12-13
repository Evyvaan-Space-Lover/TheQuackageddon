import { moveCircle } from "./collisions.js";

/** Adds a short, readable escape move and a punchier, rhythm-based quack. */
export function addDodgeAndCombat(game) {
    let dodgeRequested = false;
    let dodgeCooldown = 0;
    let dodgeTime = 0;
    let combo = 0;

    const requestDodge = event => {
        event?.preventDefault?.();
        dodgeRequested = true;
    };
    window.addEventListener("keydown", event => {
        if (!event.repeat && (event.key.toLowerCase() === "shift" || event.key.toLowerCase() === "k")) requestDodge(event);
    });
    const dodgeButton = document.getElementById("dodge-button");
    if (dodgeButton) dodgeButton.addEventListener("pointerdown", requestDodge);

    const originalUpdate = game.update.bind(game);
    game.update = delta => {
        const active = game.phase === "wave";
        dodgeCooldown = Math.max(0, dodgeCooldown - delta);
        dodgeTime = Math.max(0, dodgeTime - delta);
        if (active && dodgeRequested && dodgeCooldown <= 0) {
            dodgeTime = .2;
            dodgeCooldown = 1.15;
            game.player.invulnerable = Math.max(game.player.invulnerable, .32);
            const movement = game.input.getMovement();
            if (Math.hypot(movement.x, movement.y) < .05) {
                const length = Math.hypot(game.player.faceX, game.player.faceY) || 1;
                const blockers = [
                    ...game.getSolidObjects(),
                    ...game.horde.enemies.map(enemy => ({
                        type: "circle", x: enemy.x, y: enemy.y, radius: enemy.getCollisionRadius(game.player.height)
                    }))
                ];
                moveCircle(game.player, game.player.faceX / length * 72, game.player.faceY / length * 72, game.player.height * .28, blockers);
            }
        }
        dodgeRequested = false;
        const baseSpeed = game.player.speed;
        if (active && dodgeTime > 0) game.player.speed = baseSpeed * 2.45;
        originalUpdate(delta);
        game.player.speed = baseSpeed;
    };

    const originalAttack = game.attack.bind(game);
    game.attack = () => {
        const charged = combo > 0 && combo % 4 === 3;
        game.audio?.play("quack");
        combo++;
        game.attackTimer = charged ? .48 : .3;
        game.attackFlash = charged ? .34 : .24;
        const range = charged ? 230 : 185;
        for (const enemy of [...game.horde.enemies]) {
            const dx = enemy.x - game.player.x;
            const dy = enemy.y - game.player.y;
            const distance = Math.hypot(dx, dy) || 1;
            const facing = (dx * game.player.faceX + dy * game.player.faceY) / distance;
            if (distance > range || (!charged && facing < -.28)) continue;
            const defeated = enemy.takeDamage(game.attackDamage + (charged ? 1 : 0));
            if (defeated) 
            {
              
              game.coins += enemy.config.reward + game.player.shellBonus;
              game.audio.play("turtleDIE");
            }
            const shove = charged ? 105 : 38;
            const blockers = [
                ...game.getSolidObjects(),
                { type: "circle", x: game.player.x, y: game.player.y, radius: game.player.height * .28 },
                ...game.horde.enemies
                    .filter(other => other !== enemy)
                    .map(other => ({ type: "circle", x: other.x, y: other.y, radius: other.getCollisionRadius(game.player.height) }))
            ];
            moveCircle(enemy, dx / distance * shove, dy / distance * shove, enemy.getCollisionRadius(game.player.height), blockers);
        }
        game.horde.enemies = game.horde.enemies.filter(enemy => enemy.alive);
        game.updateHUD();
        if (!game.horde.livingCount && !game.spawnQueue.length && game.phase === "wave") game.finishWave();
    };

    // Keep references to the original methods available for debugging and future tuning.
    game.baseAttack = originalAttack;
}
