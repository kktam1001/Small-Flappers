import {
    Instanced2DParticleSystemView
} from "../../../../anigraph/starter/nodes/instancedParticlesSystem/Instanced2DParticleSystemView";
import { ASerializable, Color, GetAppState, Mat3 } from "../../../../anigraph";
import { FireflyParticle } from "./FireflyParticle";
import { FireflyParticleSystemModel } from "./FireflyParticleSystemModel";

@ASerializable("FireflyParticleSystemView")
export class FireflyParticleSystemView extends Instanced2DParticleSystemView<FireflyParticle> {

    get2DTransformForParticleIndex(i: number): Mat3 {
        let particle = this.model.particles[i];
        let appState = GetAppState();
        let sizeMultiplier = appState.getState(FireflyParticleSystemModel.ParticleSizeKey) ?? 2.0;
        let finalSize = particle.radius * sizeMultiplier * particle.glowBoost;
        return Mat3.Translation2D(particle.position).times(Mat3.Scale2D(finalSize));
    }


    getColorForParticleIndex(i: number): Color {
        let particle = this.model.particles[i];
        let color = particle.color.clone();
        color.a = Math.min(1.0, color.a * particle.glowBoost);
        return color;
    }

    update(args: any): void {
        this.setTransform(this.model.transform);
    }


    updateParticles(...args: any[]) {
        for (let i = 0; i < this.model.particles.length; i++) {
            if (!this.model.particles[i].visible) {
                this.particlesElement.setMatrixAt(i, Mat3.Zeros());
            } else {
                this.particlesElement.setMatrixAndColorAt(
                    i,
                    this._getTransformForParticleIndex(i),
                    this._getColorForParticleIndex(i),
                    true
                );
            }
        }

        this.particlesElement.setNeedsUpdate();
        this.update([]);
    }
}



