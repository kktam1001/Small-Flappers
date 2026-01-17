import {
    ASerializable,
    Mat3,
    Polygon2D,
    V2,
    Vec2
} from "../../../../anigraph";
import { Polygon2DModel } from "../../../../anigraph/starter/nodes/polygon2D";

@ASerializable("BirdModel")
export class BirdModel extends Polygon2DModel {
    position: Vec2;
    _velocity: Vec2;
    _score: number;

    _minVelocity: number = 1;
    _normalGravity: number;
    _holdGravity: number = -15.0;
    isSpacePressed: boolean = false;

    _scoreY: number = 1.1;
    isScoring: boolean = false;

    xPos: number = -5;

    lastUpdate: number;

    radius: number;

    normalMaterial: any;
    jumpMaterial: any;

    constructor(transform?: Mat3) {

        super(undefined, transform);

        this.position = V2(this.xPos, 0);
        this._velocity = V2(0, 0);
        this._score = 0;

        this._normalGravity = -0.5;

        this.lastUpdate = 0;

        this.radius = 0.5;
        this._setVerts(Polygon2D.SquareXYUV(this.radius * 2));

    }

    set minVelocity(value: number) {
        this._minVelocity = value;
    }

    get velocity() {
        return this._velocity;
    }

    set velocity(value: Vec2) {
        this._velocity = value;
        if (this._velocity.x < this._minVelocity) {
            this._velocity.x = this._minVelocity;
        }
    }

    set normalGravity(value: number) {
        this._normalGravity = value;
    }

    reset(time: number) {
        this._score = 0;
        this.position = V2(this.xPos, 0);
        this._velocity = V2(0, 0);
        this.lastUpdate = time;
    }

    get score() {
        return this._score;
    }

    get scoreY() {
        return this._scoreY;
    }

    set scoreY(value: number) {
        this._scoreY = value;
    }

    updatePosition() {
        this.position.x = this.xPos;
        this.setTransform(Mat3.Translation2D(this.position).times(Mat3.Rotation(Math.atan2(this._velocity.y, this._velocity.x))));
    }

    getPositionUpdate() {
        return this.position.x - this.xPos;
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

        const baseGravity = -2.0;
        const gravity = this.isSpacePressed ? this._holdGravity : baseGravity;
        const x_push = this.isSpacePressed ? 0.05 : 0;
        this._velocity = this._velocity.plus(V2(x_push, gravity * delta));
        this.position = this.position.plus(this._velocity.times(delta));

        const floorY = -10;
        if (this.position.y < floorY) {
            this.position.y = floorY;
            this._velocity.y = 0;
        }
        if (!this.isScoring && this.position.y > this._scoreY) {
            this._score++;
            this.isScoring = true;
        }
        if (this.position.y < this._scoreY) {
            this.isScoring = false;
        }
    }
}
