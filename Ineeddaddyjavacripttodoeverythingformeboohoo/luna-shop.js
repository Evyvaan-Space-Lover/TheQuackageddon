
const assets = new URL("../assets/", import.meta.url);

export function createLunaShopkeeper() {
    const scene = document.createElement("figure");
    scene.className = "shop-scene";
    scene.setAttribute("aria-label", "Luna stands behind her pond-shop counter");

    const background = document.createElement("img");
    background.className = "shop-background";
    background.src = new URL("world/empty-rustic-wooden-table-blurred-600w-2693518413.jpg", assets);
    background.alt = "The wooden shop counter";
    background.decoding = "async";

    const portrait = document.createElement("img");
    portrait.className = "luna-portrait";
    portrait.src = new URL("characters/1000009531.png", assets);
    portrait.alt = "Luna, the cat who runs the pond shop";
    portrait.decoding = "async";

    background.onerror = () => console.error("Luna shop background failed to load:", background.src);
    portrait.onerror = () => console.error("Luna portrait failed to load:", portrait.src);

    scene.append(background, portrait);
    return scene;
}
