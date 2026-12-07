import { Groups, Integer, Maximum, Minimum, Property, Required } from "@tsed/schema";
import type { ContentGiftBox } from "@cookids/domain/schemas/ContentGiftBoxSchema.js";

export class OrderGiftBox {
  @Property()
  @Required()
  boxId!: string;

  @Property()
  @Required()
  @Integer()
  @Minimum(1)
  @Maximum(48)
  quantity!: number;

  @Property()
  @Required()
  @Groups("!create")
  boxName!: string;

  @Property()
  @Required()
  @Minimum(0)
  @Groups("!create")
  unitPrice!: number;

  @Property()
  @Required()
  @Minimum(0)
  @Groups("!create")
  get total(): number {
    return this.quantity * this.unitPrice;
  }

  setBox(box: ContentGiftBox) {
    this.boxName = box.name;
    this.unitPrice = box.price;
    return this;
  }
}
