import { Color, Particle2D, V2, Vec2, ASerializable } from "../../../../anigraph";


@ASerializable("GroundParticle")
export class GroundParticle implements Particle2D {
    position: Vec2;
    visible: boolean = true;
    radius: number;
    depth: number = 0;
    color: Color;

    startTime: number;

    static size: number = 0.3;

    constructor(position?: Vec2, radius?: number, time?: number) {
        this.position = position ?? V2();
        this.radius = radius ?? GroundParticle.size;
        this.startTime = time ?? 0;
        this.color = Color.Random();
        this.color.a = 0.5;
        this.visible = false;
    }

    show(time: number) {
        this.visible = true;
        this.startTime = time;
        this.color = Color.Random();
        this.radius = GroundParticle.size;
    }

    hide() {
        this.visible = false;
    }
}



