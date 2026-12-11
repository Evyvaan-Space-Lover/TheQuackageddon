export function canOccupyCircle(x, y, radius, obstacles) {
    return obstacles.every(obstacle => {
        const minimumDistance = radius + obstacle.radius;
        return Math.hypot(x - obstacle.x, y - obstacle.y) >= minimumDistance;
    });
}

export function moveCircle(entity, dx, dy, radius, obstacles) {
    const nextX = entity.x + dx;
    if (canOccupyCircle(nextX, entity.y, radius, obstacles)) entity.x = nextX;

    const nextY = entity.y + dy;
    if (canOccupyCircle(entity.x, nextY, radius, obstacles)) entity.y = nextY;
}
