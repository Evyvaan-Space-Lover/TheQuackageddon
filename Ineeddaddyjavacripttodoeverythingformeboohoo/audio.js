




const assets = new URL("../assets/", import.meta.url);

export class GameAudio {
    constructor() {
        this.sounds = {
            meow: new Audio(new URL("meow.m4a", assets)),
            quack: new Audio(new URL("quack.m4a", assets)),
            turtleDIE: new Audio(new URL("TurtleDIE.m4a", assets))
        };

        Object.values(this.sounds).forEach(sound => {
            sound.preload = "auto";
            sound.volume = .8;
        });
    }

    play(name) {
        const sound = this.sounds[name];
        if (!sound) return;

        const copy = sound.cloneNode();
        copy.volume = sound.volume;
        copy.play().catch(error => console.warn(`Audio failed: ${name}`, error));
    }

    startMusic() {}
}

