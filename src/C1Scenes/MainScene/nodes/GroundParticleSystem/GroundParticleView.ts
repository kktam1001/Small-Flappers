import {
    Instanced2DParticleSystemView
} from "../../../../anigraph/starter/nodes/instancedParticlesSystem/Instanced2DParticleSystemView";
import { ASerializable, Color, Mat3 } from "../../../../anigraph";
import { GroundParticle } from "./GroundParticle";

@ASerializable("GroundParticleView")
export class GroundParticleView extends Instanced2DParticleSystemView<GroundParticle> {

    get2DTransformForParticleIndex(i: number): Mat3 {
        let particle = this.model.particles[i];
        return Mat3.Translation2D(particle.position).times(Mat3.Scale2D(particle.radius));
    }

    getColorForParticleIndex(i: number): Color {
        return this.model.particles[i].color;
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
