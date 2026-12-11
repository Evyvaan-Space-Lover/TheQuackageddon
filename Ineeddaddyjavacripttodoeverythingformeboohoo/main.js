import { Game } from "./game.js";
import { FourierRenderer } from "./fourier-renderer.js";
import { addDodgeAndCombat } from "./gameplay.js";
import { makeLunaShopkeeper } from "./luna-shop.js";

async function loadJSON(url, name) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Couldn't load ${name} (${response.status}). Check the file path and run this through a web server.`);
    return response.json();
}

async function startGame() {
    try {
        const assetRoot = new URL("../assets/", import.meta.url);
        const [manifest, johnData, story] = await Promise.all([
            loadJSON(new URL("world/pond.json", assetRoot), "pond layout"),
            loadJSON(new URL("characters/john-duckinson.json", assetRoot), "John Duckinson"),
            loadJSON(new URL("../data/story.json", import.meta.url), "chronicle")
        ]);
        const names = [...new Set(manifest.assets || [])];
        if (!names.length || !manifest.placements?.length) throw new Error("The pond layout has no assets or placements.");
        const loaded = [];
        for (let i = 0; i < names.length; i += 3) {
            const batch = await Promise.all(names.slice(i, i + 3).map(async name => [name, new FourierRenderer(await loadJSON(new URL(`world/${encodeURIComponent(name)}`, assetRoot), name))]));
            loaded.push(...batch);
        }
        const renderers = new Map(loaded);
        const worldAssets = manifest.placements.map(place => {
            const renderer = renderers.get(place.asset);
            if (!renderer) throw new Error(`The pond layout refers to a missing asset: ${place.asset}`);
            return { ...place, renderer };
        });
        const game = new Game(document.getElementById("game"), new FourierRenderer(johnData), worldAssets, manifest.world, story);
        addDodgeAndCombat(game);
        makeLunaShopkeeper(game);
        game.start();
    } catch (error) {
        console.error(error);
        document.getElementById("loading-screen").hidden = true;
        document.getElementById("error-screen").hidden = false;
        document.getElementById("error-message").textContent = error.message || "Something stopped the pond from loading.";
    }
}

startGame();
