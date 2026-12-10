import { Game } from "./game.js";
import { FourierRenderer } from "./fourier-renderer.js";

async function loadJSON(url, description) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(
            `Couldn't load ${description}: ${response.status}`
        );
    }

    return response.json();
}

async function loadWorldAssets() {
    const worldURL = new URL(
        "../../assets/world/pond.json",
        import.meta.url
    );

    let worldData;

    try {
        worldData = await loadJSON(
            worldURL,
            "the pond world manifest"
        );
    } catch (error) {
        // An empty manifest is allowed while the world
        // is still being built.
        console.warn(
            "No pond manifest yet. Starting with an empty world.",
            error
        );

        return [];
    }

    const placements = worldData.placements || [];

    const loadedAssets = await Promise.all(
        placements.map(async placement => {
            const assetURL = new URL(
                placement.asset,
                worldURL
            );

            const assetData = await loadJSON(
                assetURL,
                placement.asset
            );

            return {
                renderer: new FourierRenderer(assetData),
                x: placement.x || 0,
                y: placement.y || 0,
                height: placement.height || 100,
                rotation: placement.rotation || 0,
                facing: placement.facing || 1,
                layer: placement.layer || 0
            };
        })
    );

    return loadedAssets;
}

async function startGame() {
    const canvas = document.getElementById("game");

    try {
        const johnURL = new URL(
            "../../assets/characters/john-duckinson.json",
            import.meta.url
        );

        const johnAsset = await loadJSON(
            johnURL,
            "John Duckinson's character asset"
        );

        const john = new FourierRenderer(johnAsset);

        const worldAssets = await loadWorldAssets();

        const game = new Game(canvas, john);

        game.worldAssets = worldAssets;

        game.start();

    } catch (error) {
        console.error(error);

        const ctx = canvas.getContext("2d");

        canvas.width = 800;
        canvas.height = 450;

        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, 800, 450);

        ctx.fillStyle = "#222";
        ctx.font = "18px monospace";
        ctx.fillText(
            "Couldn't load the game.",
            30,
            50
        );

        ctx.font = "13px monospace";
        ctx.fillText(
            error.message,
            30,
            80
        );
    }
}

startGame();
