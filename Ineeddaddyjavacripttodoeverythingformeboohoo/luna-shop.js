const LUNA_IMAGE = new URL("../../assets/characters/1000009531.png", import.meta.url);

/** Give Luna a portrait-and-speech-bubble shop intro, while leaving the shop stock in Game. */
export function makeLunaShopkeeper(game) {
    const showShop = game.showShop.bind(game);
    game.showShop = () => {
        showShop();
        const card = game.ui["screen-extra"].querySelector(".shop-cat");
        if (!card) return;

        card.classList.add("luna-shop-card");
        card.setAttribute("aria-label", "Luna, the shopkeeper");

        const portraitWrap = document.createElement("div");
        portraitWrap.className = "luna-portrait-wrap";
        const portrait = document.createElement("img");
        portrait.className = "luna-portrait";
        portrait.src = LUNA_IMAGE.href;
        portrait.alt = "Luna, the real-life cat who runs the pond shop";
        portrait.loading = "lazy";
        portrait.decoding = "async";
        const name = document.createElement("span");
        name.className = "luna-name-tag";
        name.textContent = "Luna";
        portraitWrap.append(portrait, name);

        const bubble = document.createElement("div");
        bubble.className = "luna-speech";
        bubble.setAttribute("aria-live", "polite");
        const hello = document.createElement("p");
        hello.textContent = "Oh! A customer. I'm Luna. I keep the useful things under the counter—have a look, and don't mind the pawprints.";
        const aside = document.createElement("span");
        aside.className = "luna-aside";
        aside.textContent = "(I accept pond shells. Exact change is appreciated.)";
        bubble.append(hello, aside);

        card.replaceChildren(portraitWrap, bubble);
    };
}
