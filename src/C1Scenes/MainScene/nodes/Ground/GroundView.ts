import {
    ANodeView, APolygon2DGraphic, Color,
    NodeTransform3D, V2,
    V3,
    Vector,
    VertexArray2D
} from "../../../../anigraph";
import {SplineModel} from "../Spline";


export class GroundView extends ANodeView{
    shape!:APolygon2DGraphic;
    nSamplesPerSegment:number=25;
    get model():SplineModel{
        return this._model as SplineModel;
    }

    init(): void {
        this.shape = new APolygon2DGraphic(this.getSplineVerts(this.nSamplesPerSegment), Color.Green());
        this.registerAndAddGraphic(this.shape);
    }

    update(): void {
        this.shape.setVerts2D(this.getSplineVerts(this.nSamplesPerSegment));
        // this.shape.setVerts2D(new VertexArray2D([V2(0,0), V2(1,1), V2(0,1)]));
        this.setTransform(new NodeTransform3D(V3(0.0, 0.0, -0.1)));
    }

    getSplineVerts(samplesPerSegment?:number){
        let splineVerts = new VertexArray2D()
        try {
            samplesPerSegment = samplesPerSegment??this.nSamplesPerSegment;
            splineVerts.initColorAttribute();
            if (this.model.verts.length > 1) {
                let totalSamples = samplesPerSegment*this.model.nBezierSegments;
                let progressSamples = Vector.LinSpace(0,1,totalSamples);
                for(let progress of progressSamples.elements) {
                    splineVerts.addVertex(
                        this.model.getPointForProgress(progress),
                        this.model.getColorForProgress(progress)
                    );
                }
            }else{
                splineVerts=this.model.verts;
            }
            splineVerts.addVertex(V2(10,-20));
            splineVerts.addVertex(V2(-10,-20));
            return splineVerts;
        }catch(e){
            console.error(e);
            if(this.model.verts.nVerts>1) {
                let startPointH = this.model.verts.position.getAt(0);
                let startPoint = V2(startPointH.x, startPointH.y);
                let startColor = this.model.verts.color.getAt(0);
                return VertexArray2D.FromLists([
                        startPoint,
                        startPoint.plus(V2(0.01, 0.01))
                    ],
                    [
                        startColor,
                        startColor
                    ])
            }else{
                return new VertexArray2D();
            }
        }
    }

}
