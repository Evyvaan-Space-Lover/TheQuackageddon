
export class FourierRenderer {
    constructor(asset) {
        if (asset.format !== "your-sine-to-start") {
            throw new Error("Unsupported Fourier asset format.");
        }

        this.asset = asset;
        this.sampleCount = asset.asset?.sampleCount || 256;
        this.duration = asset.animation?.duration || 1;
        this.loop = asset.animation?.loop ?? true;

        this.layers = asset.layers.map(layer => ({
            ...layer,
            walkCache: []
        }));

        this.bounds = this.calculateBounds();
        this.buildCaches();
    }

    reconstruct(coefficients) {
        const points = [];

        for (let n = 0; n < this.sampleCount; n++) {
            const t = n / this.sampleCount;

            let real = 0;
            let imaginary = 0;

            for (const coefficient of coefficients) {
                const angle =
                    2 * Math.PI * coefficient.frequency * t;

                const cos = Math.cos(angle);
                const sin = Math.sin(angle);

                real += coefficient.re * cos - coefficient.im * sin;
                imaginary += coefficient.re * sin + coefficient.im * cos;
            }

            points.push({
                x: real,
                y: -imaginary
            });
        }

        return points;
    }

    createPath(points) {
        const path = new Path2D();

        if (!points?.length) return path;

        path.moveTo(points[0].x, points[0].y);

        for (let i = 1; i < points.length; i++) {
            path.lineTo(points[i].x, points[i].y);
        }

        path.closePath();
        return path;
    }

    calculateBounds() {
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;

        for (const layer of this.layers) {
            const frame = layer.keyframes?.[0];
            if (!frame) continue;

            const points = this.reconstruct(frame.coefficients);

            for (const point of points) {
                minX = Math.min(minX, point.x);
                minY = Math.min(minY, point.y);
                maxX = Math.max(maxX, point.x);
                maxY = Math.max(maxY, point.y);
            }
        }

        if (!Number.isFinite(minX)) {
            return {
                width: 1,
                height: 1,
                centerX: 0,
                centerY: 0
            };
        }

        return {
            minX,
            minY,
            maxX,
            maxY,
            width: maxX - minX,
            height: maxY - minY,
            centerX: (minX + maxX) / 2,
            centerY: (minY + maxY) / 2
        };
    }

    buildCaches() {
        for (const layer of this.layers) {
            const frames = [...(layer.keyframes || [])]
                .sort((a, b) => a.time - b.time);

            layer.walkCache = frames.map(frame => ({
                time: frame.time,
                points: this.reconstruct(frame.coefficients)
            }));
        }
    }

    blendPoints(a, b, amount) {
        return a.map((point, i) => ({
            x: point.x + (b[i].x - point.x) * amount,
            y: point.y + (b[i].y - point.y) * amount
        }));
    }

    getIdlePoints(layer) {
        return layer.walkCache[0]?.points || [];
    }

    getWalkPoints(layer, time) {
        const frames = layer.walkCache;

        if (!frames.length) return [];
        if (frames.length === 1) return frames[0].points;

        let t = this.duration > 0
            ? time / this.duration
            : 0;

        if (this.loop) {
            t = ((t % 1) + 1) % 1;
        } else {
            t = Math.max(0, Math.min(1, t));
        }

        for (let i = 0; i < frames.length - 1; i++) {
            const before = frames[i];
            const after = frames[i + 1];

            if (t >= before.time && t <= after.time) {
                const span = after.time - before.time;

                const amount = span === 0
                    ? 0
                    : (t - before.time) / span;

                return this.blendPoints(
                    before.points,
                    after.points,
                    amount
                );
            }
        }

        if (this.loop) {
            const before = frames[frames.length - 1];
            const after = frames[0];

            const adjustedTime =
                t < after.time ? t + 1 : t;

            const span = after.time + 1 - before.time;

            const amount = span === 0
                ? 0
                : (adjustedTime - before.time) / span;

            return this.blendPoints(
                before.points,
                after.points,
                Math.max(0, Math.min(1, amount))
            );
        }

        return frames[frames.length - 1].points;
    }

    draw(ctx, options = {}) {
        const {
            x = 0,
            y = 0,
            height = 200,
            time = 0,
            facing = 1,
            rotation = 0,
            alpha = 1,
            mode = "idle"
        } = options;

        if (!this.bounds.height) return;

        const scale = height / this.bounds.height;

        ctx.save();

        ctx.globalAlpha *= alpha;

        ctx.translate(x, y);
        ctx.rotate(rotation);

        ctx.scale(
            scale * (facing < 0 ? -1 : 1),
            scale
        );

        ctx.translate(
            -this.bounds.centerX,
            -this.bounds.centerY
        );

        for (const layer of this.layers) {
            const points = mode === "walk"
                ? this.getWalkPoints(layer, time)
                : this.getIdlePoints(layer);

            if (!points.length) continue;

            const path = this.createPath(points);

            ctx.fillStyle = layer.fill || "transparent";
            ctx.strokeStyle = layer.stroke || "transparent";

            ctx.lineWidth = (layer.strokeWidth || 0) / 150;
            ctx.lineJoin = "round";
            ctx.lineCap = "round";

            if (layer.fill && layer.fill !== "transparent") {
                ctx.fill(path);
            }

            if (layer.stroke && layer.strokeWidth > 0) {
                ctx.stroke(path);
            }
        }

        ctx.restore();
    }
}
