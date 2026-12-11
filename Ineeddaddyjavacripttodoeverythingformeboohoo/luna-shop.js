const LUNA_IMAGE = new URL("../../assets/characters/1000009531.png", import.meta.url);

/** Put Luna behind her counter and leave the shop stock in Game. */
export function makeLunaShopkeeper(game) {
    const showShop = game.showShop.bind(game);
    game.showShop = () => {
        showShop();
        const card = game.ui["screen-extra"].querySelector(".shop-cat");
        if (!card) return;

        card.classList.add("luna-shop-card");
        card.setAttribute("aria-label", "Luna behind the shop counter");

        const scene = document.createElement("div");
        scene.className = "shopkeeper-scene";
        const portrait = document.createElement("img");
        portrait.className = "luna-portrait";
        portrait.src = LUNA_IMAGE.href;
        portrait.alt = "Luna, the real-life cat who runs the pond shop";
        portrait.loading = "eager";
        portrait.decoding = "async";
        const name = document.createElement("span");
        name.className = "luna-name-tag";
        name.textContent = "Luna";
        const counter = document.createElement("div");
        counter.className = "shop-counter";
        counter.textContent = "LUNA'S COUNTER · POND SHELLS ONLY";
        scene.append(portrait, name, counter);
        card.replaceChildren(scene);
    };
}
