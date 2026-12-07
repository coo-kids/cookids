import { s } from "@tsed/schema";

export const ContentGiftBoxSchema = s.object({
  id: s.string().minLength(1).maxLength(80).required(),
  name: s.string().minLength(1).maxLength(120).required(),
  description: s.string().minLength(1).maxLength(240).required(),
  image: s.string().minLength(1).maxLength(200).required(),
  capacity: s.integer().minimum(1).required(),
  price: s.number().minimum(0).multipleOf(0.01).required()
});

export type ContentGiftBox = s.infer<typeof ContentGiftBoxSchema>;
