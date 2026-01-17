import { Color, Particle2D, V2, Vec2, ASerializable } from "../../../../anigraph";


@ASerializable("FireflyParticle")
export class FireflyParticle implements Particle2D {
    position: Vec2;
    velocity: Vec2;
    visible: boolean = true;
    radius: number;
    depth: number = 0;
    color: Color;

    wanderAngle: number;
    speed: number;

    glowBoost: number = 1.0;

    targetPosition: Vec2 | null = null;
    formingText: boolean = false;
    currentTargetIndex: number = -1;

    constructor(position?: Vec2, velocity?: Vec2, radius?: number) {
        this.position = position ?? V2();
        this.velocity = velocity ?? V2();
        this.radius = radius ?? 0.05;
        this.color = Color.FromString("#ffeb3b");
        this.visible = true;
        this.wanderAngle = Math.random() * Math.PI * 2;
        this.speed = 0.5 + Math.random() * 0.5;
        this.glowBoost = 1.0;
    }

    show() {
        this.visible = true;
    }

    hide() {
        this.visible = false;
    }
}



