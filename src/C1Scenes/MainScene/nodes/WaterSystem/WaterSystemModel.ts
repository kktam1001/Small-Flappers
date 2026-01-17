import { ASerializable, Color, GetAppState, V2, ANodeModel2D } from "../../../../anigraph";
import { Polygon2DModel } from "../../../../anigraph/starter/nodes/polygon2D";
import { getTerrainHeight } from "../../utils/terrainUtils";

@ASerializable("WaterSystemModel")
export class WaterSystemModel extends ANodeModel2D {

    waterBodies: Polygon2DModel[] = [];
    waterPositions: Map<number, { x: number, y: number, width: number }> = new Map();
    noise2D!: (x: number, y: number) => number;
    waterHeight: number = 0.6;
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
        for (let water of this.waterBodies) {
            this.removeChild(water);
        }
        this.waterBodies = [];
        this.waterPositions.clear();
    }

    generateWaterAtWorldPosition(worldX: number) {
        const noiseScale = this.noiseScale;
        const amplitude = this.amplitude;

        const terrainY = getTerrainHeight(worldX, this.noise2D, noiseScale, amplitude);
        const leftY = getTerrainHeight(worldX - 3.0, this.noise2D, noiseScale, amplitude);
        const rightY = getTerrainHeight(worldX + 3.0, this.noise2D, noiseScale, amplitude);

        if (!(terrainY < leftY && terrainY < rightY)) return;

        if (Math.min(leftY, rightY) - terrainY < 0.58) return;

        if (this.noise2D(worldX * noiseScale * 10, 1000) < 0.8) return;

        const key = Math.floor(worldX);
        for (let i = key - 3; i <= key + 3; i++) {
            if (this.waterPositions.has(i)) return;
        }

        let left_x = worldX, right_x = worldX;
        let minY = terrainY;

        for (let dx = -0.2; dx >= -2; dx -= 0.2) {

            const curr_x = worldX + dx;
            const curr_y = getTerrainHeight(curr_x, this.noise2D, noiseScale, amplitude);
            if (curr_y > terrainY + 0.5) break;
            left_x = curr_x;
            minY = Math.min(minY, curr_y);
        }

        for (let dx = 0.2; dx <= 2; dx += 0.2) {

            const curr_x = worldX + dx;
            const curr_y = getTerrainHeight(curr_x, this.noise2D, noiseScale, amplitude);
            if (curr_y > terrainY + 0.5) break;
            right_x = curr_x;
            minY = Math.min(minY, curr_y);
        }

        this.waterPositions.set(key, {
            x: (left_x + right_x) / 2,
            y: minY,
            width: right_x - left_x
        });
    }

    updateWaterBodies(scrollOffset: number, currentTime: number) {
        for (let curr_x = scrollOffset + 12; curr_x <= scrollOffset + 25; curr_x += 0.5) {
            const k = Math.floor(curr_x);
            if (!this.waterPositions.has(k)) {
                this.generateWaterAtWorldPosition(curr_x);
            }
        }

        for (let w of this.waterBodies) {
            this.removeChild(w);
        }
        this.waterBodies = [];

        this.waterPositions.forEach((pos) => {
            const screenPos = pos.x - scrollOffset;
            if (screenPos < -12 || screenPos > 12) return;

            const c = Color.FromString("#1e90ff");
            c.a = 0.7;
            const halfWidth = Math.max(pos.width / 2 * 1.5, 0.8);
            const strength = 0.2;

            const t = currentTime * 2.0;
            const leftWave = Math.sin(t + (pos.x - halfWidth) * 3.0) * strength;
            const rightWave = Math.sin(t + (pos.x + halfWidth) * 3.0) * strength;

            const topLeft = V2(screenPos - halfWidth, pos.y + this.waterHeight + leftWave);
            const topRight = V2(screenPos + halfWidth, pos.y + this.waterHeight + rightWave);
            const bottomLeft = V2(screenPos - halfWidth, pos.y);
            const bottomRight = V2(screenPos + halfWidth, pos.y);

            const verts = [
                bottomLeft,
                bottomRight,
                topRight,
                topLeft
            ];

            const water = new Polygon2DModel();
            water.setMaterial(GetAppState().CreateShaderMaterial("rgba"));
            water.verts.addVertices(verts, [c, c, c, c]);
            water.zValue = -1;
            water.signalGeometryUpdate();

            this.waterBodies.push(water);
            this.addChild(water);
        });
    }

    timeUpdate(t: number, scrollOffset: number) {
        this.updateWaterBodies(scrollOffset, t);
    }
}
