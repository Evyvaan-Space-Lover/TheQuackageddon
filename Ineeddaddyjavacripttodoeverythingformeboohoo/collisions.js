function overlapsCircle(x, y, radius, obstacle) {
    const dx = x - obstacle.x;
    const dy = y - obstacle.y;

    if (obstacle.type !== "ellipse") {
        return Math.hypot(dx, dy) < radius + obstacle.radius;
    }

    const cosine = Math.cos(obstacle.rotation || 0);
    const sine = Math.sin(obstacle.rotation || 0);
    const localX = dx * cosine + dy * sine;
    const localY = -dx * sine + dy * cosine;
    const expandedX = obstacle.radiusX + radius;
    const expandedY = obstacle.radiusY + radius;

    return (localX * localX) / (expandedX * expandedX)
        + (localY * localY) / (expandedY * expandedY) < 1;
}

function overlapDepth(x, y, radius, obstacle) {
    const dx = x - obstacle.x;
    const dy = y - obstacle.y;

    if (obstacle.type !== "ellipse") {
        return Math.max(0, radius + obstacle.radius - Math.hypot(dx, dy));
    }

    const cosine = Math.cos(obstacle.rotation || 0);
    const sine = Math.sin(obstacle.rotation || 0);
    const localX = dx * cosine + dy * sine;
    const localY = -dx * sine + dy * cosine;
    const expandedX = obstacle.radiusX + radius;
    const expandedY = obstacle.radiusY + radius;
    const distance = Math.sqrt((localX * localX) / (expandedX * expandedX) + (localY * localY) / (expandedY * expandedY));

    return Math.max(0, 1 - distance) * Math.min(expandedX, expandedY);
}

export function canOccupyCircle(x, y, radius, obstacles) {
    return obstacles.every(obstacle => !overlapsCircle(x, y, radius, obstacle));
}

function collisionNormal(x, y, radius, obstacle) {
    const dx = x - obstacle.x;
    const dy = y - obstacle.y;

    if (obstacle.type !== "ellipse") {
        const distance = Math.hypot(dx, dy) || 1;
        return { x: dx / distance, y: dy / distance };
    }

    const cosine = Math.cos(obstacle.rotation || 0);
    const sine = Math.sin(obstacle.rotation || 0);
    const localX = dx * cosine + dy * sine;
    const localY = -dx * sine + dy * cosine;
    const expandedX = obstacle.radiusX + radius;
    const expandedY = obstacle.radiusY + radius;
    const normalX = localX / (expandedX * expandedX);
    const normalY = localY / (expandedY * expandedY);
    const length = Math.hypot(normalX, normalY) || 1;

    return {
        x: (normalX * cosine - normalY * sine) / length,
        y: (normalX * sine + normalY * cosine) / length
    };
}

function moveWithSlide(entity, dx, dy, radius, obstacles) {
    let remainingX = dx;
    let remainingY = dy;

    for (let contact = 0; contact < 3 && Math.hypot(remainingX, remainingY) > .01; contact++) {
        const targetX = entity.x + remainingX;
        const targetY = entity.y + remainingY;
        if (canOccupyCircle(targetX, targetY, radius, obstacles)) {
            entity.x = targetX;
            entity.y = targetY;
            break;
        }
        if (!canOccupyCircle(entity.x, entity.y, radius, obstacles)) {
            const before = obstacles.reduce((depth, obstacle) => depth + overlapDepth(entity.x, entity.y, radius, obstacle), 0);
            const after = obstacles.reduce((depth, obstacle) => depth + overlapDepth(targetX, targetY, radius, obstacle), 0);
            if (after < before - .001) {
                entity.x = targetX;
                entity.y = targetY;
                break;
            }
        }

        let safe = 0;
        let blocked = 1;
        for (let iteration = 0; iteration < 10; iteration++) {
            const middle = (safe + blocked) / 2;
            if (canOccupyCircle(entity.x + remainingX * middle, entity.y + remainingY * middle, radius, obstacles)) safe = middle;
            else blocked = middle;
        }

        entity.x += remainingX * safe;
        entity.y += remainingY * safe;
        const contactX = entity.x + remainingX * (blocked - safe);
        const contactY = entity.y + remainingY * (blocked - safe);
        const obstacle = obstacles.find(candidate => overlapsCircle(contactX, contactY, radius, candidate));
        if (!obstacle) break;

        remainingX *= 1 - safe;
        remainingY *= 1 - safe;
        const normal = collisionNormal(contactX, contactY, radius, obstacle);
        const intoSurface = remainingX * normal.x + remainingY * normal.y;
        if (intoSurface >= 0) break;
        remainingX -= intoSurface * normal.x;
        remainingY -= intoSurface * normal.y;
    }
}

export function moveCircle(entity, dx, dy, radius, obstacles) {
    const stepLength = Math.max(4, Math.min(8, radius * .35));
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / stepLength));
    const stepX = dx / steps;
    const stepY = dy / steps;
    const startX = entity.x;
    const startY = entity.y;

    for (let step = 0; step < steps; step++) moveWithSlide(entity, stepX, stepY, radius, obstacles);

    return { x: entity.x - startX, y: entity.y - startY };
}
