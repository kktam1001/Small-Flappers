import { ASerializable, V2, Vec2 } from "../../../../anigraph";
import {
    Instanced2DParticleSystemModel
} from "../../../../anigraph/starter/nodes/instancedParticlesSystem/Instanced2DParticleSystemModel";
import { FireflyParticle } from "./FireflyParticle";

@ASerializable("FireflyParticleSystemModel")
export class FireflyParticleSystemModel extends Instanced2DParticleSystemModel<FireflyParticle> {

    static ParticleCountKey = "FireflyCount";
    static ParticleSizeKey = "FireflySize";
    static TextInputKey = "FireflyText";

    wanderStrength: number = 0.3;
    wanderSpeed: number = 1.0;
    screenBounds: number = 10;

    collisionRadius: number = 0.1;
    glowBoostAmount: number = 1.5;
    glowDecayRate: number = 9.0;

    textScale: number = 3.0;
    textAttractSpeed: number = 3.0;

    lastUpdateTime: number = 0;
    maxParticles: number = 1200;
    currentText: string = "";

    dispersalMode: boolean = false;
    dispersalStartTime: number = 0;
    dispersalDuration: number = 2.0;
    particlesPerFrame: number = 5;

    collisionCheckEnabled: boolean = true;
    collisionCheckInterval: number = 3;
    frameCounter: number = 0;


    initParticles(nParticles?: number) {
        if (nParticles === undefined) {
            nParticles = this.maxParticles;
        }

        for (let i = 0; i < nParticles; i++) {
            let randomPos = V2(
                (Math.random() - 0.5) * this.screenBounds * 2,
                (Math.random() - 0.5) * this.screenBounds * 2
            );

            let newParticle = new FireflyParticle(randomPos);

            newParticle.visible = false;

            this.addParticle(newParticle);
        }
        this.signalParticlesUpdated();
    }


    updateParticleCount(desiredCount: number) {
        desiredCount = Math.min(desiredCount, this.maxParticles);
        desiredCount = Math.max(0, desiredCount);

        for (let i = 0; i < this.particles.length; i++) {
            if (i < desiredCount) {
                if (!this.particles[i].visible) {
                    this.particles[i].position = V2(
                        (Math.random() - 0.5) * this.screenBounds * 2,
                        (Math.random() - 0.5) * this.screenBounds * 2
                    );
                    this.particles[i].wanderAngle = Math.random() * Math.PI * 2;
                }
                this.particles[i].show();
            } else {
                this.particles[i].hide();
            }
        }
        this.signalParticlesUpdated();
    }

    
    timeUpdate(t: number, ...args: any[]) {
        super.timeUpdate(t, ...args);

        let dt = this.lastUpdateTime === 0 ? 0.016 : t - this.lastUpdateTime;
        dt = Math.min(dt, 0.1);

        this.handleGradualDispersal(dt);

        this.frameCounter++;

        for (let p = 0; p < this.particles.length; p++) {
            let particle = this.particles[p];

            if (!particle.visible) continue;

            if (particle.formingText && particle.targetPosition) {

                let toTarget = particle.targetPosition.minus(particle.position);
                let distToTarget = toTarget.L2();

                if (distToTarget > 0.05) {
                    let direction = toTarget.getNormalized();
                    particle.velocity = direction.times(this.textAttractSpeed);
                    particle.position = particle.position.plus(particle.velocity.times(dt));
                } else {
                    let jitterStrength = 0.3;
                    let jitterX = (Math.random() - 0.5) * jitterStrength;
                    let jitterY = (Math.random() - 0.5) * jitterStrength;

                    particle.position = particle.targetPosition.plus(V2(jitterX, jitterY));
                    particle.velocity = V2(0, 0);
                }
            } else {
                particle.wanderAngle += (Math.random() - 0.5) * this.wanderStrength;

                particle.velocity = V2(
                    Math.cos(particle.wanderAngle),
                    Math.sin(particle.wanderAngle)
                ).times(particle.speed * this.wanderSpeed);

                particle.position = particle.position.plus(particle.velocity.times(dt));
            }

            if (particle.glowBoost > 1.0) {
                particle.glowBoost = Math.max(1.0, particle.glowBoost - this.glowDecayRate * dt);
            }

            if (Math.abs(particle.position.x) > this.screenBounds) {
                particle.wanderAngle = particle.position.x > 0 ? Math.PI : 0;
            }
            if (Math.abs(particle.position.y) > this.screenBounds) {
                particle.wanderAngle = particle.position.y > 0 ? -Math.PI / 2 : Math.PI / 2;
            }

            if (Math.abs(particle.position.x) > this.screenBounds * 1.5) {
                particle.position.x = -Math.sign(particle.position.x) * this.screenBounds;
            }
            if (Math.abs(particle.position.y) > this.screenBounds * 1.5) {
                particle.position.y = -Math.sign(particle.position.y) * this.screenBounds;
            }
        }

        if (this.collisionCheckEnabled) {
            for (let i = 0; i < this.particles.length; i++) {
                let p1 = this.particles[i];
                if (!p1.visible || p1.formingText) continue;

                for (let j = i + 1; j < this.particles.length; j++) {
                    let p2 = this.particles[j];
                    if (!p2.visible || p2.formingText) continue;

                    let distance = p1.position.minus(p2.position).L2();

                    if (distance < this.collisionRadius) {
                        p1.glowBoost = Math.max(p1.glowBoost, this.glowBoostAmount);
                        p2.glowBoost = Math.max(p2.glowBoost, this.glowBoostAmount);
                    }
                }
            }
        }

        this.signalParticlesUpdated();

        this.lastUpdateTime = t;
    }


    private assignParticlesToTargets(targetPoints: Vec2[], particleCount: number): number[] {
        const assignments: number[] = new Array(particleCount).fill(-1);

        if (targetPoints.length === 0) {
            return assignments;
        }


        const wanderPercentage = 0.12;
        const minParticlesForWandering = 20;

        let particlesForText = particleCount;
        let particlesForWandering = 0;

        if (particleCount >= minParticlesForWandering) {
            particlesForWandering = Math.floor(particleCount * wanderPercentage);
            particlesForText = particleCount - particlesForWandering;
        }

        if (particlesForText >= targetPoints.length) {
            const particlesPerTarget = Math.floor(particlesForText / targetPoints.length);
            const extraParticles = particlesForText % targetPoints.length;

            let assignmentIndex = 0;

            for (let targetIndex = 0; targetIndex < targetPoints.length; targetIndex++) {
                const particlesForThisTarget = particlesPerTarget + (targetIndex < extraParticles ? 1 : 0);

                for (let p = 0; p < particlesForThisTarget && assignmentIndex < particleCount; p++) {
                    assignments[assignmentIndex] = targetIndex;
                    assignmentIndex++;
                }
            }
        } else {
            const particlesPerTarget = Math.floor(particleCount / targetPoints.length);
            const extraParticles = particleCount % targetPoints.length;

            let assignmentIndex = 0;

            for (let targetIndex = 0; targetIndex < targetPoints.length; targetIndex++) {
                const particlesForThisTarget = particlesPerTarget + (targetIndex < extraParticles ? 1 : 0);

                for (let p = 0; p < particlesForThisTarget && assignmentIndex < particleCount; p++) {
                    assignments[assignmentIndex] = targetIndex;
                    assignmentIndex++;
                }
            }
        }

        console.log(`Assignment: ${particleCount} particles -> ${targetPoints.length} targets`);
        console.log(`Text formation: ${particlesForText} particles, Wandering: ${particlesForWandering} particles`);
        console.log(`Assignment distribution:`, assignments.slice(0, 10), '...');

        return assignments;
    }


    setTargetPoints(points: Vec2[]) {
        console.log(`Setting ${points.length} target points for ${this.getVisibleParticleCount()} particles`);

        const visibleCount = this.getVisibleParticleCount();
        const assignments = this.assignParticlesToTargets(points, visibleCount);

        let visibleIndex = 0;
        for (let i = 0; i < this.particles.length; i++) {
            if (this.particles[i].visible) {
                const targetIndex = assignments[visibleIndex];
                this.particles[i].currentTargetIndex = targetIndex;

                if (targetIndex >= 0 && targetIndex < points.length) {
                    this.particles[i].targetPosition = points[targetIndex];
                    this.particles[i].formingText = true;
                } else {
                    this.particles[i].targetPosition = null;
                    this.particles[i].formingText = false;
                }
                visibleIndex++;
            }
        }

        this.signalParticlesUpdated();
    }


    private getVisibleParticleCount(): number {
        return this.particles.filter(p => p.visible).length;
    }


    startFastBurst() {
        this.dispersalMode = true;
        this.dispersalStartTime = this.lastUpdateTime;
        this.dispersalDuration = 0.1;
        this.particlesPerFrame = 20;

        this.collisionCheckEnabled = false;

        console.log("Starting fast burst dispersal!");
    }


    startGradualDispersal() {
        this.dispersalMode = true;
        this.dispersalStartTime = this.lastUpdateTime;

        this.collisionCheckEnabled = false;

        console.log("Starting gradual dispersal of particles");
    }


    resetToWanderingMode() {
        this.startGradualDispersal();
    }


    private handleGradualDispersal(dt: number) {
        if (!this.dispersalMode) return;

        const elapsed = this.lastUpdateTime - this.dispersalStartTime;
        const progress = Math.min(elapsed / this.dispersalDuration, 1.0);

        let particlesReleased = 0;
        for (let i = 0; i < this.particles.length && particlesReleased < this.particlesPerFrame; i++) {
            if (this.particles[i].visible && this.particles[i].formingText) {
                this.particles[i].formingText = false;
                this.particles[i].targetPosition = null;
                this.particles[i].currentTargetIndex = -1;

                const angle = Math.random() * Math.PI * 2;
                const isFastBurst = this.dispersalDuration <= 0.5;
                const speed = isFastBurst ? 5.0 + Math.random() * 5.0 : 2.0 + Math.random() * 3.0;
                this.particles[i].velocity = V2(Math.cos(angle), Math.sin(angle)).times(speed);
                this.particles[i].wanderAngle = angle;

                particlesReleased++;
            }
        }

        // Check if dispersal is complete
        const stillFormingText = this.particles.filter(p => p.visible && p.formingText).length;
        console.log(`Dispersal progress: ${progress.toFixed(2)}, particles still forming text: ${stillFormingText}`);

        if (stillFormingText === 0 || progress >= 1.0) {
            for (let i = 0; i < this.particles.length; i++) {
                if (this.particles[i].visible && this.particles[i].formingText) {
                    this.particles[i].formingText = false;
                    this.particles[i].targetPosition = null;
                    this.particles[i].currentTargetIndex = -1;

                    const angle = Math.random() * Math.PI * 2;
                    const isFastBurst = this.dispersalDuration <= 0.5;
                    const speed = isFastBurst ? 5.0 + Math.random() * 5.0 : 2.0 + Math.random() * 3.0;
                    this.particles[i].velocity = V2(Math.cos(angle), Math.sin(angle)).times(speed);
                    this.particles[i].wanderAngle = angle;
                }
            }

            this.dispersalMode = false;
            this.collisionCheckEnabled = true;
            console.log("Dispersal complete - all particles released");
        }
    }
}



