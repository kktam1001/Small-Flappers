import { ASerializable, ANodeView2D } from "../../../../anigraph";
import { WaterSystemModel } from "./WaterSystemModel";

@ASerializable("WaterSystemView")
export class WaterSystemView extends ANodeView2D {
    get model(): WaterSystemModel {
        return this._model as WaterSystemModel;
    }

    init(): void {
    }

    update(): void {
    }
}
