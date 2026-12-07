<script setup lang="ts">
import { computed, type Component } from "vue";
import type { CheckoutStep } from "../composables/useCheckoutDraft.js";

type StepId = CheckoutStep | "confirmation";

const props = defineProps<{
  steps: Array<{ id: StepId; label: string; number?: string; icon?: Component }>;
  currentStep: StepId;
}>();
const emit = defineEmits<{ goToStep: [step: CheckoutStep] }>();

const currentIndex = computed(() => props.steps.findIndex((step) => step.id === props.currentStep));
</script>

<template>
  <ol class="mb-8 flex items-start font-sans text-xs font-bold uppercase tracking-[.08em] text-[#80685d] sm:mb-10">
    <li
      v-for="(step, index) in steps"
      :key="step.id"
      class="flex min-w-0 flex-1 items-center last:flex-none"
      :class="{ 'text-cookids-coral': index === currentIndex, 'text-[#8c776e]': index !== currentIndex }"
    >
      <button
        v-if="currentStep !== 'confirmation' && index < currentIndex"
        type="button"
        class="group flex items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cookids-coral focus-visible:ring-offset-2"
        :aria-label="`Revenir à l’étape ${step.label}`"
        @click="emit('goToStep', step.id as CheckoutStep)"
      >
        <span class="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full border border-cookids-coral bg-cookids-coral px-1 text-white transition-colors group-hover:bg-[#bd4f2f]"><component :is="step.icon" v-if="step.icon" class="size-4" aria-hidden="true" /><template v-else>{{ step.number }}</template></span>
        <span class="ml-2 hidden underline-offset-4 group-hover:underline lg:block">{{ step.label }}</span>
      </button>
      <template v-else>
        <span
          class="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full border px-1 transition-colors"
          :class="index <= currentIndex ? 'border-cookids-coral bg-cookids-coral text-white' : 'border-[#d9c6ba] bg-white'"
        ><component :is="step.icon" v-if="step.icon" class="size-4" aria-hidden="true" /><template v-else>{{ step.number }}</template></span>
        <span class="ml-2 hidden lg:block">{{ step.label }}</span>
      </template>
      <span v-if="index < steps.length - 1" class="mx-2 h-px min-w-2 flex-1 bg-[#dfcec3] sm:mx-3" />
    </li>
  </ol>
</template>
