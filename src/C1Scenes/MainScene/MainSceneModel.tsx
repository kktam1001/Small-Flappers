import {
    AppState,
    Color,
    GetAppState,
    Mat3, V2, Vec2,
    VertexArray2D,
    Polygon2D,
    AMaterialManager
} from "../../anigraph";
import { App2DSceneModel } from "../../anigraph/starter/App2D";
import { getTerrainHeight } from "./utils/terrainUtils";
import { Polygon2DModel } from "../../anigraph/starter/nodes/polygon2D";
import {
    SplineModel,
    BirdModel,
    LabCatModel,
    GroundParticleModel,
    FireflyParticleSystemModel,
    WaterSystemModel,
    FlowerModel
} from "./nodes";
import { makeNoise2D } from "fast-simplex-noise";
import { AudioManager } from "../../anigraph/audio/AAudioManager";

let nErrors = 0;

/**
 * This is your Scene Model class. The scene model is the main data model for your application. It is the root for a
 * hierarchy of models that make up your scene/
 */
export class MainSceneModel extends App2DSceneModel {
    noise2D!: (x: number, y: number) => number;
    scrollOffset: number = 0;
    lastTime: number = 0;
    backgroundTransitionProgress: number = 0;
    targetBackgroundState: number = 0;
    transitionSpeed: number = 1.0;
    timeToTransition: number = 10.0;
    lastTransitionTime: number = 0;
    b!: BirdModel;
    c!: LabCatModel;
    g!: SplineModel;
    flowers!: FlowerModel;
    fireflies!: FireflyParticleSystemModel;
    w!: WaterSystemModel;
    groundP!: GroundParticleModel;

    score: number = 0;
    scoreLine!: Polygon2DModel;
    gameOverScreen?: Polygon2DModel;
    birdIndicator?: Polygon2DModel;

    gameRunning: boolean = true;

    maxScore: number = 0;

    distance: number = 0;
    maxDistance: number = 0;

    wasInWater: boolean = false;

    NOISE_SCALE = 0.12;
    AMPLITUDE = 5.0;

    async PreloadAssets(): Promise<void> {
        await super.PreloadAssets();

        const appState = GetAppState();
        await appState.loadShaderMaterialModel(AMaterialManager.DefaultMaterials.INSTANCED_TEXTURE2D_SHADER);

        await this.loadTexture('./images/bird.png', "BirdTexture");
        await this.loadTexture('./images/birdDown.png', "BirdJumpTexture");
        await this.loadTexture('./images/LabCatFloatingHeadSmall.png', "LabCatTexture");
        await this.loadTexture('./images/flower.png', "FlowerTexture");
        await this.loadTexture('./images/gameover.png', "GameOverTexture");
        await this.loadTexture('./images/gradientParticle.png', "ParticleGradient");

        await AudioManager.LoadSound("BoingSound", "./sounds/boing.wav");
        await AudioManager.LoadSound("WaterSound", "./sounds/water.wav");
    }

    /**
     * This will add variables to the control pannel
     * @param appState
     */
    initAppState(appState: AppState) {
        appState.addSliderIfMissing(FireflyParticleSystemModel.ParticleCountKey, 100, 0, 200, 1);
        appState.addSliderIfMissing(FireflyParticleSystemModel.ParticleSizeKey, 2.0, 0.5, 8.0, 0.1);
    }

    /**
     * Use this function to initialize the content of the scene.
     * Generally, this will involve creating instances of ANodeModel subclasses and adding them as children of the scene:
     * ```
     * let myNewModel = new MyModelClass(...);
     * this.addChild(myNewModel);
     * ```
     *
     * You may also want to add tags to your models, which provide an additional way to control how they are rendered
     * by the scene controller. See example code below.
     */
    initScene() {
        this.noise2D = makeNoise2D();

        this.g = new SplineModel();
        this.g.interpolationMode = SplineModel.InterpolationModes.CubicBezier;
        this.addChild(this.g);
        this.generateTerrainControlPoints();

        this.w = new WaterSystemModel();
        this.w.setNoiseFunction(this.noise2D);
        this.w.setTerrainParams(this.NOISE_SCALE, this.AMPLITUDE);
        this.addChild(this.w);

        this.b = new BirdModel();

        const birdTexture = this.getTexture("BirdTexture");
        const birdMaterial = GetAppState().Create2DTextureMaterial(birdTexture);
        this.b.setMaterial(birdMaterial);
        this.b.zValue = -1;

        const birdJumpTexture = this.getTexture("BirdJumpTexture");
        const birdJumpMaterial = GetAppState().Create2DTextureMaterial(birdJumpTexture);

        this.b.normalMaterial = birdMaterial;
        this.b.jumpMaterial = birdJumpMaterial;

        const terrainHeight = this.getTerrainHeightAt(this.b.position.x);
        this.b.position.y = terrainHeight + this.b.radius;

        this.addChild(this.b);

        this.c = new LabCatModel();
        this.c.setMaterial(GetAppState().Create2DTextureMaterial(this.getTexture("LabCatTexture")));
        this.addChild(this.c);

        this.flowers = new FlowerModel();
        this.flowers.setNoiseFunction(this.noise2D);
        this.flowers.setTerrainParams(this.NOISE_SCALE, this.AMPLITUDE);
        this.flowers.setMaterial(GetAppState().Create2DTextureMaterial(this.getTexture("FlowerTexture")));
        this.flowers.zValue = -3;
        this.addChild(this.flowers);

        this.fireflies = new FireflyParticleSystemModel();
        this.fireflies.initParticles(200);
        const firefliesParticleMaterial = GetAppState().CreateShaderMaterial(AMaterialManager.DefaultMaterials.INSTANCED_TEXTURE2D_SHADER);
        firefliesParticleMaterial.setTexture("diffuse", this.getTexture("ParticleGradient"));
        this.fireflies.setMaterial(firefliesParticleMaterial);
        this.fireflies.screenBounds = 15;
        this.fireflies.zValue = -3;
        this.addChild(this.fireflies);

        this.groundP = new GroundParticleModel();
        this.groundP.initParticles();
        const groundParticleMaterial = GetAppState().CreateShaderMaterial(AMaterialManager.DefaultMaterials.INSTANCED_TEXTURE2D_SHADER);
        groundParticleMaterial.setTexture("diffuse", this.getTexture("ParticleGradient"));
        this.groundP.setMaterial(groundParticleMaterial);
        this.addChild(this.groundP);

        const scoreY = this.b.scoreY;
        const lineHeight = 0.05;
        const lineWidth = 22;

        const whiteColor = Color.FromString("#FFFFFF");
        this.scoreLine = new Polygon2DModel(
            Polygon2D.ColoredRectangle(lineWidth, lineHeight, whiteColor)
        );

        const rgbaMaterial = GetAppState().Create2DRGBAMaterial();
        this.scoreLine.setMaterial(rgbaMaterial);
        this.scoreLine.zValue = -2;
        this.scoreLine.setTransform(Mat3.Translation2D(V2(0, scoreY)));
        this.scoreLine.signalGeometryUpdate();

        this.addChild(this.scoreLine);

        this.maxScore = 0;
    }

    generateTerrainControlPoints() {
        const numPoints = 100;
        const noiseScale = this.NOISE_SCALE;
        const amplitude = this.AMPLITUDE;

        const positions: Vec2[] = [];
        const colors: Color[] = [];
        const color = Color.FromString("#4a7c59");
        const spacing = 22.0 / (numPoints - 1);

        for (let i = 0; i < numPoints; i++) {
            const x = -11 + i * spacing;
            const noiseX = x + this.scrollOffset;
            const y = getTerrainHeight(noiseX, this.noise2D, noiseScale, amplitude);

            positions.push(V2(x, y));
            colors.push(color);
        }

        this.g.verts.addVertices(positions, colors);
        this.g.signalGeometryUpdate();
    }

    getTerrainHeightAt(x: number): number {
        const terrainPoints = this.g.verts.position;

        for (let i = 0; i < terrainPoints.nVerts - 1; i++) {
            const p1 = terrainPoints.getAt(i);
            const p2 = terrainPoints.getAt(i + 1);

            if (x >= p1.x && x <= p2.x) {
                const alpha = (x - p1.x) / (p2.x - p1.x);
                return (1 - alpha) * p1.y + alpha * p2.y;
            }
        }
        return terrainPoints.getAt(0).y;
    }

    checkBackgroundTransition(gameTime: number) {
        if (gameTime - this.lastTransitionTime >= this.timeToTransition) {
            this.targetBackgroundState = this.targetBackgroundState === 0 ? 1 : 0;
            this.lastTransitionTime = gameTime;
        }
    }

    getCurrentBackgroundColor(): Color {
        const lightColor = Color.FromString("#87ceeb");
        const darkColor = Color.FromString("#1a1a2e");

        const t = this.backgroundTransitionProgress;
        return new Color(
            lightColor.r * (1 - t) + darkColor.r * t,
            lightColor.g * (1 - t) + darkColor.g * t,
            lightColor.b * (1 - t) + darkColor.b * t,
            1.0
        );
    }

    collisionCheck(position: Vec2, radius: number, terrain: SplineModel): [Vec2, number] {
        let firstCollisionPoint = undefined;
        let lastCollisionPoint = undefined;
        let minDistance = Infinity;
        const birdPosition = position;
        const terrainPoints = terrain.verts.position;
        for (let i = 0; i < terrainPoints.nVerts; i++) {
            const terrainPoint = terrainPoints.getAt(i);
            const terrainPointVec2 = V2(terrainPoint.x, terrainPoint.y);
            const distance = terrainPointVec2.minus(birdPosition).L2();

            if (distance < radius) {
                if (distance < minDistance) {
                    minDistance = distance;
                }
                if (firstCollisionPoint === undefined) {
                    firstCollisionPoint = terrainPoint;
                }

            } else {
                if (firstCollisionPoint !== undefined) {
                    lastCollisionPoint = terrainPoint;
                    break;
                }
            }
        }

        if (firstCollisionPoint === undefined || lastCollisionPoint === undefined) {
            return [V2(0, 0), minDistance];
        }

        let collisionVector = lastCollisionPoint.minus(firstCollisionPoint);
        let perpendicularVector = V2(-collisionVector.y, collisionVector.x).getNormalized();
        return [perpendicularVector, minDistance];
    }

    isBirdInWater(): boolean {
        const birdPos = this.b.position.x + this.scrollOffset;
        let inWater = false;

        this.w.waterPositions.forEach((water) => {
            const waterLeft = water.x - (water.width / 2);
            const waterRight = water.x + (water.width / 2);
            const waterTop = water.y + this.w.waterHeight;

            if (birdPos > waterLeft && birdPos < waterRight &&
                this.b.position.y < waterTop && this.b.position.y > water.y) {
                inWater = true;
            }
        });
        return inWater;
    }

    createGameOverScreen() {
        if (this.gameOverScreen) return;

        const width = 22;
        const height = 22;

        const gameOverVerts = [
            V2(-width / 2, -height / 2),
            V2(width / 2, -height / 2),
            V2(width / 2, height / 2),
            V2(-width / 2, height / 2)
        ];
        const white = Color.FromString("#FFFFFF");

        this.gameOverScreen = new Polygon2DModel();
        this.gameOverScreen.verts.addVertices(gameOverVerts, [white, white, white, white]);

        this.gameOverScreen.verts.initUVAttribute();
        this.gameOverScreen.verts.uv.pushArray([
            V2(0, 0),
            V2(1, 0),
            V2(1, 1),
            V2(0, 1)
        ]);

        const texture = this.getTexture("GameOverTexture");
        const material = GetAppState().Create2DTextureMaterial(texture);
        this.gameOverScreen.setMaterial(material);

        this.gameOverScreen.signalGeometryUpdate();
        this.addChild(this.gameOverScreen);
    }

    createBirdIndicator() {
        if (this.birdIndicator) return;

        const indicatorSize = 0.3;
        const indicatorColor = Color.FromString("#FF0000");
        const triangleVerts = [
            V2(-indicatorSize, 0),
            V2(indicatorSize, 0),
            V2(0, indicatorSize)
        ];

        this.birdIndicator = new Polygon2DModel();
        this.birdIndicator.verts.addVertices(triangleVerts, [indicatorColor, indicatorColor, indicatorColor]);

        const rgbaMaterial = GetAppState().Create2DRGBAMaterial();
        this.birdIndicator.setMaterial(rgbaMaterial);
        this.birdIndicator.signalGeometryUpdate();
        this.addChild(this.birdIndicator);
    }

    newGame(time: number): void {
        this.gameRunning = true;

        if (this.gameOverScreen) {
            this.gameOverScreen.visible = false;
        }

        if (this.birdIndicator) {
            this.birdIndicator.visible = false;
        }

        this.scrollOffset = 0;
        this.distance = 0;
        this.wasInWater = false;

        this.noise2D = makeNoise2D();

        this.g._setVerts(new VertexArray2D());
        this.g.verts.initColorAttribute();
        this.generateTerrainControlPoints();

        this.w.reset();
        this.w.setNoiseFunction(this.noise2D);
        this.w.setTerrainParams(this.NOISE_SCALE, this.AMPLITUDE);

        this.flowers.reset();
        this.flowers.setNoiseFunction(this.noise2D);
        this.flowers.setTerrainParams(this.NOISE_SCALE, this.AMPLITUDE);

        this.b.reset(time);
        this.score = this.b.score;
        const terrainHeight = this.getTerrainHeightAt(this.b.position.x);
        this.b.position.y = terrainHeight + this.b.radius;

        this.c.reset(time);

        this.lastTransitionTime = time;
        this.backgroundTransitionProgress = 0;
        this.targetBackgroundState = 0;
    }

    timeUpdate(t: number) {
        try {
            if (!this.gameRunning) {
                return;
            }
            if (this.gameRunning) {
                const deltaTime = this.lastTime === 0 ? (1 / 60) : t - this.lastTime;
                this.lastTime = t;

                // Check day/night transition
                this.checkBackgroundTransition(t);
                if (this.backgroundTransitionProgress !== this.targetBackgroundState) {

                    const direction = this.targetBackgroundState > this.backgroundTransitionProgress ? 1 : -1;

                    this.backgroundTransitionProgress += direction * this.transitionSpeed * deltaTime;

                    if (direction > 0) {
                        this.backgroundTransitionProgress = Math.min(this.backgroundTransitionProgress, this.targetBackgroundState);
                    } else {
                        this.backgroundTransitionProgress = Math.max(this.backgroundTransitionProgress, this.targetBackgroundState);
                    }
                }

                this.g._setVerts(new VertexArray2D());
                this.g.verts.initColorAttribute();
                this.generateTerrainControlPoints();

                this.w.timeUpdate(t, this.scrollOffset);
                this.flowers.timeUpdate(t, this.scrollOffset);
                this.g.timeUpdate(t);

                this.b.timeUpdate(t);
                this.c.timeUpdate(t);

                // Update bird indicator
                const topOfScreen = 10;
                if (this.b.position.y > topOfScreen) {
                    this.createBirdIndicator();
                    if (this.birdIndicator) {
                        this.birdIndicator.visible = true;

                        const baseScale = 1.5;
                        const linearScale = 0.1;
                        const scale = baseScale - ((this.b.position.y - topOfScreen) * linearScale);
                        const clamp = Math.max(scale, 0.3);

                        this.birdIndicator.setTransform(
                            Mat3.Translation2D(V2(this.b.xPos, topOfScreen - 0.5))
                                .times(Mat3.Scale2D(clamp))
                        );
                        this.birdIndicator.signalGeometryUpdate();
                    }
                }
                else {
                    if (this.birdIndicator) {
                        this.birdIndicator.visible = false;
                    }
                }

                // Update fireflies
                this.fireflies.timeUpdate(t);
                const desiredFireflyCount = GetAppState().getState(FireflyParticleSystemModel.ParticleCountKey) as number;
                const actualCount = this.backgroundTransitionProgress > 0.5 ? desiredFireflyCount : 0;
                this.fireflies.updateParticleCount(actualCount);

                // Update score
                this.score = this.b.score;
                if (this.score > this.maxScore) {
                    this.maxScore = this.b.score;
                }

                // Check flower collision
                let usedFlower = false;
                if (this.flowers.checkCollision(this.b.position, this.b.radius)) {
                    if (this.b.velocity.y <= 0) {
                        this.b.velocity.y = -this.b.velocity.y;
                        this.b.velocity.addVector(this.flowers.bouncePower);
                        usedFlower = true;
                        AudioManager.playSound("BoingSound");
                    }
                }

                // Check ground collision
                let [collisionVector, minDistance] = this.collisionCheck(this.b.position, this.b.radius, this.g);
                if (minDistance !== Infinity) {
                    this.b.position = this.b.position.plus(collisionVector.times(this.b.radius - minDistance));

                    const velocityNormal = this.b._velocity.dot(collisionVector);
                    if (velocityNormal < 0) {
                        this.b.velocity = this.b._velocity.minus(collisionVector.times(velocityNormal * 0.5));
                    }

                    this.groundP.showParticle(t, this.b.position.minus(collisionVector.times(this.b.radius * 0.8)));
                }

                // Check flower collision
                if (!usedFlower && this.flowers.checkCollision(this.b.position, this.b.radius)) {
                    if (this.b.velocity.y > 0) {
                        this.b.velocity.y = 0;
                        this.b.velocity.addVector(this.flowers.bouncePower);
                    }
                }

                // Move lab cat
                if (this.c.position.x > -11) {
                    if (this.c.position.x > this.b.xPos) {
                        this.c.position.x = this.b.xPos;
                    }
                    this.c.position.y = this.getTerrainHeightAt(this.c.position.x) + this.c.radius;

                    const distance = this.c.position.minus(this.b.position).L2();
                    if (distance < this.c.radius + this.b.radius) {
                        this.gameRunning = false;

                        this.createGameOverScreen();
                        if (this.gameOverScreen) {
                            this.gameOverScreen.visible = true;
                        }
                        // writeFileSync(this.scoreFilePath, this.maxScore.toString(), 'utf-8');
                    }
                }

                // Check water collision
                const collision = this.isBirdInWater();
                if (collision) {
                    this.b.velocity = this.b.velocity.times(0.9);
                    if (!this.wasInWater) {
                        AudioManager.playSound("WaterSound");
                    }
                }
                this.wasInWater = collision;

                // Scroll screen, fix bird's position
                this.scrollOffset += this.b.getPositionUpdate();
                this.c.updatePosition(this.b.getPositionUpdate());
                this.groundP.timeUpdate(t, this.b.getPositionUpdate());
                this.b.updatePosition();

                // Update distance
                this.distance = Math.round(this.scrollOffset);
                if (this.distance > this.maxDistance) {
                    this.maxDistance = Math.round(this.distance);
                    this.signalComponentUpdate();
                }

                // Update ground
                this.g._setVerts(new VertexArray2D());
                this.g.verts.initColorAttribute();
                this.generateTerrainControlPoints();
            }

            this.signalComponentUpdate();

        } catch (e) {
            if (nErrors < 1) {
                console.error(e);
                nErrors += 1;
            }
        }
    }
}
