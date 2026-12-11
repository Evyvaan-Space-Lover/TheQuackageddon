const LUNA_IMAGE = new URL("../../assets/characters/1000009531.png", import.meta.url);

/** Swap the placeholder shop cat for Luna's real portrait and a handwritten shop intro. */
export function makeLunaShopkeeper(game) {
    const showShop = game.showShop.bind(game);
    game.showShop = () => {
        showShop();
        const card = game.ui["screen-extra"].querySelector(".shop-cat");
        if (!card) return;

        card.classList.add("luna-shop-card");
        card.setAttribute("aria-label", "Luna, the shopkeeper");
        const portrait = document.createElement("img");
        portrait.className = "luna-portrait";
        portrait.src = LUNA_IMAGE.href;
        portrait.alt = "Luna, the real-life cat who runs the pond shop";
        portrait.loading = "lazy";
        portrait.decoding = "async";

        const note = document.createElement("div");
        note.className = "luna-shop-note";
        const name = document.createElement("strong");
        name.textContent = "Luna";
        const intro = document.createElement("p");
        intro.textContent = "Pond shopkeeper, nap enthusiast, and strictly cash-in-shells.";
        const aside = document.createElement("span");
        aside.textContent = "(she has inspected your pockets)";
        note.append(name, intro, aside);
        card.replaceChildren(portrait, note);
    };
}
