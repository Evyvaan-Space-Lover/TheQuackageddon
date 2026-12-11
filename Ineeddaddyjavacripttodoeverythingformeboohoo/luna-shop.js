const LUNA_IMAGE = new URL("../../assets/characters/1000009531.png", import.meta.url);
const SHOP_BACKGROUND = new URL("../../assets/world/empty-rustic-wooden-table-blurred-600w-2693518413.jpg", import.meta.url);

export function createLunaShopkeeper() {
    const scene = document.createElement("figure");
    scene.className = "shop-scene";
    scene.setAttribute("aria-label", "Luna stands behind her pond-shop counter");

    const background = document.createElement("img");
    background.className = "shop-background";
    background.src = SHOP_BACKGROUND.href;
    background.alt = "Blurred shop shelves and a rustic wooden tabletop with a Shutterstock watermark.";
    background.decoding = "async";

    const portrait = document.createElement("img");
    portrait.className = "luna-portrait";
    portrait.src = LUNA_IMAGE.href;
    portrait.alt = "Luna, the cat who runs the pond shop";
    portrait.decoding = "async";

    scene.append(background, portrait);
    return scene;
}
