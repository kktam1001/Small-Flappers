import {
    ASerializable,
    Mat3,
    Polygon2D,
    V2,
    Vec2
} from "../../../../anigraph";
import { Polygon2DModel } from "../../../../anigraph/starter/nodes/polygon2D";

@ASerializable("LabCatModel")
export class LabCatModel extends Polygon2DModel {
    position: Vec2;
    angle: number;
    _velocity: Vec2;

    lastUpdate: number;
    lastSpeedInc: number;
    speedInterval: number;

    initialSpeed: number;
    initialPos: number;

    radius: number;

    constructor(transform?: Mat3) {

        super(undefined, transform);

        this.initialSpeed = 1;
        this.initialPos = -8;

        this.position = V2(this.initialPos, 0);
        this._velocity = V2(this.initialSpeed, 0);
        this.angle = 0;

        this.lastUpdate = 0;
        this.lastSpeedInc = 0;
        this.speedInterval = 10;

        this.radius = 0.5;
        this._setVerts(Polygon2D.SquareXYUV(this.radius * 2));
    }

    reset(time: number): void {
        this.position = V2(this.initialPos, 0);
        this._velocity = V2(this.initialSpeed, 0);
        this.lastUpdate = time;
        this.lastSpeedInc = time;
    }

    get velocity() {
        return this._velocity;
    }

    set velocity(value: Vec2) {
        this._velocity = value;
    }

    updatePosition(xMovement: number) {
        this.position.x -= xMovement;
        this.setTransform(Mat3.Translation2D(this.position).times(Mat3.Rotation(this.angle)));
    }

    setAngle(x: number, y: number) {
        this.angle = Math.atan2(this._velocity.y, this._velocity.x);
        this.setTransform(Mat3.Translation2D(this.position).times(Mat3.Rotation(this.angle)));

    }

    /**
     * Updates bird position and velocity with gravity
     * @param currentTime
     */
    timeUpdate(currentTime: number) {
        if (this.lastUpdate === 0) {
            this.lastUpdate = currentTime;
            return;
        }

        let delta = currentTime - this.lastUpdate;
        this.lastUpdate = currentTime;

        this.position = this.position.plus(this._velocity.times(delta));

        if (currentTime - this.lastSpeedInc > this.speedInterval) {
            this.velocity.x += 1;
            this.lastSpeedInc = currentTime;
            console.log("speed up!");
        }
        this.setTransform(Mat3.Translation2D(this.position).times(Mat3.Rotation(this.angle)));
    }
}
