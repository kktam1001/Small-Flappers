export function getTerrainHeight(
    worldX: number,
    noise2D: (x: number, y: number) => number,
    noiseScale: number,
    amplitude: number
): number {
    return -10 + (noise2D(worldX * noiseScale, 0) + 1) * 0.5 * amplitude + 1;
}
