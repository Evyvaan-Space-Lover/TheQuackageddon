const LUNA_IMAGE = new URL("../../assets/characters/1000009531.png", import.meta.url);

export function createLunaShopkeeper() {
    const scene = document.createElement("figure");
    scene.className = "shop-scene";
    scene.setAttribute("aria-label", "Luna stands behind her pond-shop counter");

    const sign = document.createElement("div");
    sign.className = "shop-sign";
    sign.textContent = "LUNA'S POND GOODS";

    const shelves = document.createElement("div");
    shelves.className = "shop-shelves";
    shelves.setAttribute("aria-hidden", "true");
    for (let shelfIndex = 0; shelfIndex < 2; shelfIndex++) {
        const shelf = document.createElement("div");
        shelf.className = `shop-shelf shop-shelf-${shelfIndex + 1}`;
        for (let itemIndex = 0; itemIndex < 3; itemIndex++) {
            const product = document.createElement("span");
            product.className = `shop-product shop-product-${itemIndex + 1}`;
            shelf.append(product);
        }
        shelves.append(shelf);
    }

    const portrait = document.createElement("img");
    portrait.className = "luna-portrait";
    portrait.src = LUNA_IMAGE.href;
    portrait.alt = "Luna, the cat who runs the pond shop";
    portrait.decoding = "async";

    const counter = document.createElement("div");
    counter.className = "shop-counter";
    counter.textContent = "LUNA'S COUNTER";
    counter.setAttribute("aria-hidden", "true");

    scene.append(sign, shelves, portrait, counter);
    return scene;
}
