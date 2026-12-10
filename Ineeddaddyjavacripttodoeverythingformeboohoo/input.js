export class Input {
    constructor() {
        this.keys = new Set();
        this.actions = new Set();
        this.joystick = { x: 0, y: 0 };
        this.mobileEnabled = matchMedia("(pointer: coarse)").matches || innerWidth <= 800;
        this.createTouchControls();

        window.addEventListener("keydown", e => {
            const key = e.key.toLowerCase();
            this.keys.add(key);
            if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) e.preventDefault();
        });
        window.addEventListener("keyup", e => this.keys.delete(e.key.toLowerCase()));
        window.addEventListener("blur", () => { this.keys.clear(); this.actions.clear(); this.resetJoystick(); });
    }

    createTouchControls() {
        const panel = document.getElementById("touch-controls");
        const base = document.getElementById("virtual-joystick");
        const knob = document.getElementById("joystick-knob");
        const attack = document.getElementById("attack-button");
        if (!panel || !base || !knob || !attack) return;
        panel.hidden = !this.mobileEnabled;

        // This little knob has exactly one job.
        let pointerId = null;
        base.addEventListener("pointerdown", e => {
            e.preventDefault(); pointerId = e.pointerId; base.setPointerCapture(pointerId); this.updateJoystick(e, base, knob);
        });
        base.addEventListener("pointermove", e => { if (e.pointerId === pointerId) this.updateJoystick(e, base, knob); });
        const stopStick = e => { if (e.pointerId !== pointerId) return; pointerId = null; this.resetJoystick(); };
        base.addEventListener("pointerup", stopStick); base.addEventListener("pointercancel", stopStick); base.addEventListener("lostpointercapture", stopStick);

        attack.addEventListener("pointerdown", e => { e.preventDefault(); attack.setPointerCapture(e.pointerId); this.actions.add("attack"); });
        const stopAttack = () => this.actions.delete("attack");
        attack.addEventListener("pointerup", stopAttack); attack.addEventListener("pointercancel", stopAttack); attack.addEventListener("lostpointercapture", stopAttack);
    }

    updateJoystick(e, base, knob) {
        const rect = base.getBoundingClientRect();
        let x = e.clientX - rect.left - rect.width / 2, y = e.clientY - rect.top - rect.height / 2;
        const max = rect.width * .32, length = Math.hypot(x, y);
        if (length > max) { x *= max / length; y *= max / length; }
        this.joystick = { x: x / max, y: y / max };
        knob.style.transform = `translate(${x}px,${y}px)`;
    }

    resetJoystick() {
        this.joystick = { x: 0, y: 0 };
        const knob = document.getElementById("joystick-knob");
        if (knob) knob.style.transform = "translate(0,0)";
    }

    getMovement() {
        let x = (this.keys.has("d") || this.keys.has("arrowright") ? 1 : 0) - (this.keys.has("a") || this.keys.has("arrowleft") ? 1 : 0);
        let y = (this.keys.has("s") || this.keys.has("arrowdown") ? 1 : 0) - (this.keys.has("w") || this.keys.has("arrowup") ? 1 : 0);
        if (this.mobileEnabled) { x += this.joystick.x; y += this.joystick.y; }
        const length = Math.hypot(x, y);
        if (length > 1) { x /= length; y /= length; }
        return { x, y };
    }

    reset() { this.keys.clear(); this.actions.clear(); this.resetJoystick(); }

    isActionDown(action) {
        if (this.actions.has(action)) return true;
        if (action === "attack") return this.keys.has(" ") || this.keys.has("j");
        return false;
    }
}
