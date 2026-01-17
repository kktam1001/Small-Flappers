import { ASerializable, ANodeView } from "../../../../anigraph";
import { FlowerModel } from "./FlowerModel";

@ASerializable("FlowerView")
export class FlowerView extends ANodeView {
    get model(): FlowerModel {
        return this._model as FlowerModel;
    }

    init(): void {
    }

    update(args: any): void {
    }
}

