import { ASerializable, V2, Vec2, Mat3, Polygon2D, ANodeModel2D } from "../../../../anigraph";
import { Polygon2DModel } from "../../../../anigraph/starter/nodes/polygon2D";
import { getTerrainHeight } from "../../utils/terrainUtils";

@ASerializable("FlowerModel")
export class FlowerModel extends ANodeModel2D {
    flowers: Polygon2DModel[] = [];
    flowerPositions: Map<number, { x: number, y: number, width: number }> = new Map();
    noise2D!: (x: number, y: number) => number;
    width = 1.1;
    height = 1.1;

    bouncePower = V2(0.5, 3);
    noiseScale: number = 0.12;
    amplitude: number = 5.0;

    setNoiseFunction(noise2D: (x: number, y: number) => number) {
        this.noise2D = noise2D;
    }

    setTerrainParams(noiseScale: number, amplitude: number) {
        this.noiseScale = noiseScale;
        this.amplitude = amplitude;
    }

    reset() {
        for (let flower of this.flowers) {
            this.removeChild(flower);
        }
        this.flowers = [];
        this.flowerPositions.clear();
    }

    generateFlowerAtWorldPosition(worldX: number) {
        const noiseScale = this.noiseScale;
        const amplitude = this.amplitude;

        const terrainY = getTerrainHeight(worldX, this.noise2D, noiseScale, amplitude);
        const leftY = getTerrainHeight(worldX - 3.0, this.noise2D, noiseScale, amplitude);
        const rightY = getTerrainHeight(worldX + 3.0, this.noise2D, noiseScale, amplitude);

        if (!(terrainY > leftY && terrainY > rightY)) return;

        if (terrainY - Math.max(leftY, rightY) < 0.41) return;

        if (this.noise2D(worldX * noiseScale * 10, 1000) < 0.8) return;

        const key = Math.floor(worldX);
        for (let i = key - 3; i <= key + 3; i++) {
            if (this.flowerPositions.has(i)) return;
        }

        let left_x = worldX, right_x = worldX;
        let maxY = terrainY;

        for (let dx = -0.2; dx >= -2; dx -= 0.2) {
            const curr_x = worldX + dx;
            const curr_y = getTerrainHeight(curr_x, this.noise2D, noiseScale, amplitude);
            if (curr_y < terrainY - 0.5) break;
            left_x = curr_x;
            maxY = Math.max(maxY, curr_y);
        }

        for (let dx = 0.2; dx <= 2; dx += 0.2) {
            const curr_x = worldX + dx;
            const curr_y = getTerrainHeight(curr_x, this.noise2D, noiseScale, amplitude);
            if (curr_y < terrainY - 0.5) break;
            right_x = curr_x;
            maxY = Math.max(maxY, curr_y);
        }

        this.flowerPositions.set(key, {
            x: (left_x + right_x) / 2,
            y: maxY,
            width: right_x - left_x
        });
    }

    updateFlowerBodies(scrollOffset: number, currentTime: number) {
        for (let curr_x = scrollOffset + 12; curr_x <= scrollOffset + 25; curr_x += 0.5) {
            const k = Math.floor(curr_x);
            if (!this.flowerPositions.has(k)) {
                this.generateFlowerAtWorldPosition(curr_x);
            }
        }

        for (let f of this.flowers) {
            this.removeChild(f);
        }
        this.flowers = [];

        this.flowerPositions.forEach((pos) => {
            const screenPos = pos.x - scrollOffset;
            if (screenPos < -12 || screenPos > 12) return;

            this.createFlowerPolygon(V2(screenPos, pos.y));
        });
    }

    timeUpdate(t: number, scrollOffset: number) {
        this.updateFlowerBodies(scrollOffset, t);
    }

    createFlowerPolygon(position: Vec2) {
        const flower = new Polygon2DModel();

        flower._setVerts(Polygon2D.SquareXYUV(this.width));

        const parentMaterial = this.material;
        if (parentMaterial) {
            flower.setMaterial(parentMaterial);
        }

        const adjustedPosition = V2(position.x, position.y + this.height / 2 - 0.1);
        flower.setTransform(Mat3.Translation2D(adjustedPosition));
        flower.zValue = -1;
        flower.signalGeometryUpdate();

        this.flowers.push(flower);
        flower.zValue = -3;
        this.addChild(flower);
    }

    checkCollision(pos: Vec2, radius: number): boolean {
        for (let flower of this.flowers) {
            const transform = flower.transform.getMatrix();
            const centerX = transform.c2.x;
            const centerY = transform.c2.y;

            let x = Math.abs(pos.x - centerX);
            let y = Math.abs(pos.y - centerY);

            if (x > (this.width / 2 + radius)) continue;
            if (y > (this.height / 2 + radius)) continue;

            if (x <= (this.width / 2)) return true;
            if (y <= (this.height / 2)) return true;

            let cornerDistance_sq = Math.pow(x - this.width / 2, 2) + Math.pow(y - this.height / 2, 2);
            if (cornerDistance_sq <= (radius * radius)) {
                return true;
            }
        }
        return false;
    }
}

