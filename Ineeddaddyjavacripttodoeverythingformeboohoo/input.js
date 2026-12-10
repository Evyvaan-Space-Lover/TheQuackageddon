
export class Input {
    constructor() {
        this.keys = new Set();
        this.actions = new Set();
        this.joystick = { x: 0, y: 0, active: false };
        this.mobileEnabled = matchMedia("(pointer: coarse)").matches || innerWidth <= 800;
        this.createMobileControls();

        window.addEventListener("keydown", e => {
            this.keys.add(e.key.toLowerCase());
            if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) e.preventDefault();
        });
        window.addEventListener("keyup", e => this.keys.delete(e.key.toLowerCase()));
        window.addEventListener("blur", () => {
            this.keys.clear();
            this.actions.clear();
            this.resetJoystick();
        });
    }

    createMobileControls() {
        const toggle = document.createElement("button");
        toggle.id = "touch-toggle";
        toggle.textContent = `TOUCH CONTROLS: ${this.mobileEnabled ? "ON" : "OFF"}`;

        const panel = document.createElement("div");
        panel.id = "touch-panel";
        panel.hidden = !this.mobileEnabled;
        panel.innerHTML = `<div id="virtual-joystick"><div id="joystick-knob"></div></div><div id="touch-actions"><button data-action="interact">INTERACT</button><button data-action="attack">ATTACK</button></div>`;
        document.body.append(toggle, panel);

        toggle.addEventListener("click", () => {
            this.mobileEnabled = !this.mobileEnabled;
            toggle.textContent = `TOUCH CONTROLS: ${this.mobileEnabled ? "ON" : "OFF"}`;
            panel.hidden = !this.mobileEnabled;
            if (!this.mobileEnabled) { this.resetJoystick(); this.actions.clear(); }
        });

        const base = panel.querySelector("#virtual-joystick");
        const knob = panel.querySelector("#joystick-knob");
        let pointerId = null;

        base.addEventListener("pointerdown", e => {
            if (!this.mobileEnabled) return;
            e.preventDefault();
            pointerId = e.pointerId;
            base.setPointerCapture(pointerId);
            this.updateJoystick(e, base, knob);
        });
        base.addEventListener("pointermove", e => {
            if (e.pointerId === pointerId) this.updateJoystick(e, base, knob);
        });

        const release = e => {
            if (e.pointerId !== pointerId) return;
            pointerId = null;
            this.resetJoystick();
        };
        base.addEventListener("pointerup", release);
        base.addEventListener("pointercancel", release);
        base.addEventListener("lostpointercapture", release);

        panel.querySelectorAll("[data-action]").forEach(button => {
            const action = button.dataset.action;
            button.addEventListener("pointerdown", e => {
                if (!this.mobileEnabled) return;
                e.preventDefault();
                button.setPointerCapture(e.pointerId);
                this.actions.add(action);
            });
            const stop = () => this.actions.delete(action);
            button.addEventListener("pointerup", stop);
            button.addEventListener("pointercancel", stop);
            button.addEventListener("lostpointercapture", stop);
        });
    }

    updateJoystick(e, base, knob) {
        const rect = base.getBoundingClientRect();
        let dx = e.clientX - rect.left - rect.width / 2;
        let dy = e.clientY - rect.top - rect.height / 2;
        const max = rect.width * 0.34;
        const distance = Math.hypot(dx, dy);
        if (distance > max) { dx *= max / distance; dy *= max / distance; }
        this.joystick = { x: dx / max, y: dy / max, active: true };
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
    }

    resetJoystick() {
        this.joystick = { x: 0, y: 0, active: false };
        const knob = document.querySelector("#joystick-knob");
        if (knob) knob.style.transform = "translate(0px, 0px)";
    }

    getMovement() {
        let x = (this.keys.has("d") || this.keys.has("arrowright") ? 1 : 0) - (this.keys.has("a") || this.keys.has("arrowleft") ? 1 : 0);
        let y = (this.keys.has("s") || this.keys.has("arrowdown") ? 1 : 0) - (this.keys.has("w") || this.keys.has("arrowup") ? 1 : 0);
        if (this.mobileEnabled) { x += this.joystick.x; y += this.joystick.y; }
        const length = Math.hypot(x, y);
        if (length > 1) { x /= length; y /= length; }
        return { x, y };
    }

    isActionPressed(action) { return this.actions.has(action); }
}
