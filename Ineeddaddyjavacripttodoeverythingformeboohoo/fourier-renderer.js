export class FourierRenderer {
    constructor(asset, detail = 256) 
  {
        if (asset.format !== "your-sine-to-start") throw new Error("Unsupported Fourier asset format."); /* an editor i made */
        this.asset = asset;
        this.sampleCount = asset.asset?.sampleCount || 256;
        this.duration = asset.animation?.duration || 1;
        this.loop = asset.animation?.loop ?? true;
        this.detail = Math.max(8, Math.min(256, detail));
        this.layers = asset.layers.map(layer => ({ ...layer, walkCache: [], idlePath: null }));
        this.buildCaches();
    }

    reconstruct(coefficients) {
        const points = [], selected = coefficients.slice(0, this.detail);
        for (let n = 0; n < this.sampleCount; n++) {
            const t = n / this.sampleCount;
            let real = 0, imaginary = 0;
            for (const c of selected) {
                const angle = 2 * Math.PI * c.frequency * t, cos = Math.cos(angle), sin = Math.sin(angle);
                real += c.re * cos - c.im * sin;
                imaginary += c.re * sin + c.im * cos;
            }
            points.push({ x: real, y: -imaginary });
        }
        return points;
    }

    createPath(points) {
        const path = new Path2D();
        if (!points.length) return path;
        path.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) path.lineTo(points[i].x, points[i].y);
        path.closePath();
        return path;
    }

    calculateBounds() {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const layer of this.layers) {
            const frame = layer.keyframes?.[0];
            if (!frame) continue;
            for (const p of this.reconstruct(frame.coefficients)) {
                minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
                maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y);
            }
        }
        if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 1, maxY: 1, width: 1, height: 1, centerX: 0, centerY: 0 };
        return { minX, minY, maxX, maxY, width: Math.max(.001, maxX - minX), height: Math.max(.001, maxY - minY), centerX: (minX + maxX) / 2, centerY: (minY + maxY) / 2 };
    }

    buildCaches() {
        for (const layer of this.layers) {
            const frames = [...(layer.keyframes || [])].sort((a, b) => a.time - b.time);
            layer.walkCache = frames.map(frame => ({ time: frame.time, points: this.reconstruct(frame.coefficients) }));
            layer.idlePath = this.createPath(layer.walkCache[0]?.points || []);
        }
        this.bounds = this.calculateBounds();
    }

    setDetail(detail) {
        const next = Math.max(8, Math.min(256, Math.round(detail)));
        if (next === this.detail) return;
        this.detail = next;
        this.buildCaches();
    }

    blendPoints(a, b, amount) {
        return a.map((p, i) => ({ x: p.x + (b[i].x - p.x) * amount, y: p.y + (b[i].y - p.y) * amount }));
    }

    getWalkPoints(layer, time) {
        const frames = layer.walkCache;
        if (!frames.length) return [];
        if (frames.length === 1) return frames[0].points;
        let t = this.duration > 0 ? time / this.duration : 0;
        t = this.loop ? ((t % 1) + 1) % 1 : Math.max(0, Math.min(1, t));
        for (let i = 0; i < frames.length - 1; i++) {
            const before = frames[i], after = frames[i + 1];
            if (t >= before.time && t <= after.time) {
                const span = after.time - before.time;
                return this.blendPoints(before.points, after.points, span ? (t - before.time) / span : 0);
            }
        }
        if (this.loop) {
            const before = frames[frames.length - 1], after = frames[0];
            const at = t < after.time ? t + 1 : t, span = after.time + 1 - before.time;
            return this.blendPoints(before.points, after.points, span ? Math.max(0, Math.min(1, (at - before.time) / span)) : 0);
        }
        return frames[frames.length - 1].points;
    }

    draw(ctx, options = {}) {
        const { x = 0, y = 0, height = 200, time = 0, facing = 1, rotation = 0, alpha = 1, mode = "idle" } = options;
        if (!this.bounds.height) return;
        const scale = height / this.bounds.height;
        ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(rotation);
        ctx.scale(scale * (facing < 0 ? -1 : 1), scale); ctx.translate(-this.bounds.centerX, -this.bounds.centerY);
        for (const layer of this.layers) {
            const path = mode === "walk" ? this.createPath(this.getWalkPoints(layer, time)) : layer.idlePath;
            if (!path) continue;
            ctx.fillStyle = layer.fill || "transparent"; ctx.strokeStyle = layer.stroke || "transparent";
            ctx.lineWidth = (layer.strokeWidth || 0) / 150; ctx.lineJoin = "round"; ctx.lineCap = "round";
            if (layer.fill && layer.fill !== "transparent") ctx.fill(path);
            if (layer.stroke && layer.strokeWidth > 0) ctx.stroke(path);
        }
        ctx.restore();
    }
}
