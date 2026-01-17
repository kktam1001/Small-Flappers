import { ASerializable, Vec2 } from "../../../../anigraph";
import {
    Instanced2DParticleSystemModel
} from "../../../../anigraph/starter/nodes/instancedParticlesSystem/Instanced2DParticleSystemModel";
import { GroundParticle } from "./GroundParticle";

@ASerializable("GroundParticleModel")
export class GroundParticleModel extends Instanced2DParticleSystemModel<GroundParticle> {

    sizeDecayRate: number = 0.4;
    lifespan: number = 0.5;

    lastUpdateTime: number = 0;
    maxParticles: number = 10;

    lastParticleCreation: number = 0;
    particleInterval: number = 0.15;

    initParticles(nParticles?: number) {
        if (nParticles === undefined) {
            nParticles = this.maxParticles;
        }

        for (let i = 0; i < nParticles; i++) {
            let newParticle = new GroundParticle();

            this.addParticle(newParticle);
        }
        this.signalParticlesUpdated();
    }

    showParticle(time: number, position: Vec2): void {
        if (time-this.lastParticleCreation > this.particleInterval) {
            this.lastParticleCreation = time;
            for (let p = 0; p < this.particles.length; p++) {
                let particle = this.particles[p];
                if (!particle.visible) {
                    console.log("new particle");
                    particle.position = position.clone();
                    particle.show(time);
                    return;
                }
            }
            console.log("not enough particles");
        }
    }

    timeUpdate(t: number, xMovement: number, ...args: any[]) {
        super.timeUpdate(t, ...args);
        let delta = t - this.lastUpdateTime;

        for (let p = 0; p < this.particles.length; p++) {
            let particle = this.particles[p];

            if (!particle.visible) continue;

            particle.position.x -= xMovement;
            particle.radius -= delta*this.sizeDecayRate;

            if (t-particle.startTime > this.lifespan) {
                particle.hide();
            }
        }

        this.signalParticlesUpdated();

        this.lastUpdateTime = t;
    }

    private getVisibleParticleCount(): number {
        return this.particles.filter(p => p.visible).length;
    }
}



