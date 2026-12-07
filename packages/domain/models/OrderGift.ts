import { OnDeserialize } from "@tsed/json-mapper";
import { CollectionOf, ForwardGroups, Groups, MaxLength, MinItems, Minimum, Property, Required } from "@tsed/schema";
import { OrderGiftBox } from "./OrderGiftBox.js";

export class OrderGift {
  @Property()
  @Required()
  @CollectionOf(OrderGiftBox)
  @MinItems(1)
  @ForwardGroups()
  boxes!: OrderGiftBox[];

  @Property()
  @MaxLength(500)
  @OnDeserialize((value?: string) => value?.trim())
  comment?: string;

  @Property()
  @Required()
  @Minimum(0)
  @Groups("!create")
  get total(): number {
    return this.boxes.reduce((total, box) => total + box.total, 0);
  }
}
