<script setup lang="ts">
import AppHeader from '~/components/AppHeader.vue';

const metrics = [
  { label: 'Ordens de serviço abertas', value: '—', detail: 'Módulo por implementar' },
  { label: 'Veículos registados', value: '—', detail: 'Módulo por implementar' },
  { label: 'Aguardam aprovação', value: '—', detail: 'Módulo por implementar' },
];
</script>

<template>
  <main class="shell">
    <AppHeader
      badge="Painel demonstrativo"
      :links="[
        { label: 'Início', to: '/' },
        { label: 'Página do veículo', to: '/v/demo-token' },
      ]"
    />

    <section class="page">
      <p class="eyebrow">Área da oficina</p>
      <h1 class="page-title">Bom trabalho começa com organização.</h1>
      <p class="lead">
        Este é o ponto de partida do painel. Os indicadores serão ligados aos módulos reais à
        medida que forem implementados.
      </p>
      <div class="card-grid">
        <article v-for="item in metrics" :key="item.label" class="panel">
          <p class="metric-label">{{ item.label }}</p>
          <p class="metric-value">{{ item.value }}</p>
          <span class="placeholder">{{ item.detail }}</span>
        </article>
      </div>
      <h2 class="section-heading">Próximos módulos</h2>
      <div class="panel empty-state">
        <div class="empty-icon">＋</div>
        <strong>Clientes e veículos</strong>
        <p class="note">
          O primeiro módulo funcional deverá permitir localizar um cliente, registar um automóvel
          e gerar a sua identidade digital.
        </p>
      </div>
      <p class="footer"><NuxtLink to="/">← Voltar ao início</NuxtLink></p>
    </section>
  </main>
</template>
