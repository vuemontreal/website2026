<template>
  <UCarousel
    v-if="items.length"
    v-slot="{ item }"
    arrows
    dots
    :items="items"
    :ui="{ item: 'basis-full sm:basis-1/2 lg:basis-1/3' }"
  >
    <NuxtLink
      :to="item.fullUrl || item.thumbUrl"
      external
      target="_blank"
      rel="noopener noreferrer"
      class="group block aspect-[4/3] overflow-hidden rounded-2xl border border-gray-200/80 bg-gray-100 shadow-sm transition hover:shadow-md dark:border-gray-800 dark:bg-gray-800"
    >
      <NuxtImg
        :src="item.thumbUrl || item.fullUrl"
        :alt="item.alt || 'Vue Montreal'"
        width="480"
        height="360"
        class="size-full object-cover transition duration-300 group-hover:scale-105"
        loading="lazy"
      />
    </NuxtLink>
  </UCarousel>
</template>

<script setup lang="ts">
export interface CarouselItem {
  thumbUrl: string
  fullUrl?: string
  alt?: string
}

withDefaults(defineProps<{
  items?: CarouselItem[]
}>(), {
  items: () => [],
})
</script>

