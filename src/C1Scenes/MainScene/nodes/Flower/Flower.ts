import { Particle2D, V2, Vec2, ASerializable } from "../../../../anigraph";


@ASerializable("Flower")
export class Flower implements Particle2D {
    position: Vec2;
    depth: number = 0;
    visible: boolean = true;
    bounced: boolean = false;

    constructor(position?: Vec2, velocity?: Vec2, radius?: number) {
        this.position = position ?? V2();
        this.visible = false;
    }

    show() {
        this.visible = true;
    }

    hide() {
        this.visible = false;
        this.bounced = false;
    }
}



