<script setup lang="ts">
type NavigationLink = {
  label: string;
  to: string;
};

withDefaults(
  defineProps<{
    badge: string;
    links?: NavigationLink[];
    brandLink?: boolean;
  }>(),
  {
    links: () => [],
    brandLink: true,
  },
);
</script>

<template>
  <header class="topbar">
    <NuxtLink v-if="brandLink" class="brand" to="/" aria-label="CarroEmDia - início">
      <span class="brand-mark">C</span>
      <span>CarroEmDia</span>
    </NuxtLink>
    <div v-else class="brand">
      <span class="brand-mark">C</span>
      <span>CarroEmDia</span>
    </div>

    <nav v-if="links.length" class="topnav" aria-label="Navegação principal">
      <NuxtLink v-for="link in links" :key="link.to" :to="link.to">
        {{ link.label }}
      </NuxtLink>
    </nav>

    <span class="pill">{{ badge }}</span>
  </header>
</template>
