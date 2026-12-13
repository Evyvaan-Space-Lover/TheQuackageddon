






const root = new URL("../../assets/", import.meta.url);

export class GameAudio 
{
    constructor() {
        this.sounds = 
        {
            meow: new Audio(new URL("meow.m4a", root)),
            quack: new Audio(new URL("quack.m4a", root)),
            turtleDIE: new Audio(new URL("TurtleDIE.m4a", root))
        };


      
        this.music = new Audio(new URL("music/HappyClappyLoop.wav", root));
        this.music.loop = true;
        this.music.volume = .22;
        Object.values(this.sounds).forEach(sound => sound.preload = "auto");
    }

    play(name) 
  {
        const sound = this.sounds[name];
        if (!sound) return;
        const copy = sound.cloneNode();
        copy.volume = .8;
        copy.play().catch(() => {});
    }

    startMusic() 
  {
        this.music.play().catch(() => {});
    }
}
