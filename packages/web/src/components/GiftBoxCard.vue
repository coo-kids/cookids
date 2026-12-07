<script setup lang="ts">
import type { ContentGiftBox } from "@cookids/domain/schemas/ContentGiftBoxSchema.js";
import { formatEuro } from "@cookids/domain/utils/formatEuro.js";
import QuantitySelector from "./QuantitySelector.vue";

defineProps<{ box: ContentGiftBox; quantity: number }>();
const emit = defineEmits<{ change: [quantity: number] }>();
</script>

<template>
  <article class="flex flex-col gap-4 rounded-xl bg-white p-4 shadow-sm sm:flex-row sm:items-center">
    <img class="h-32 w-full shrink-0 rounded-lg object-cover sm:size-28" :src="box.image" :alt="box.name" />
    <div class="flex-1">
      <h2 class="m-0 text-xl">{{ box.name }}</h2>
      <p class="mb-1 mt-1 text-[#695149]">{{ box.description }}</p>
      <p class="m-0 font-sans text-sm font-bold text-[#80685d]">Jusqu'à {{ box.capacity }} cookies</p>
    </div>
    <div class="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
      <span class="font-sans font-bold">{{ formatEuro(box.price) }}</span>
      <QuantitySelector :quantity="quantity" @change="emit('change', $event)" />
    </div>
  </article>
</template>
