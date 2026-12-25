<script setup lang="ts">
import AppHeader from '~/components/AppHeader.vue';
</script>

<template>
  <main class="shell">
    <AppHeader
      badge="Versão inicial"
      :links="[
        { label: 'Painel da oficina', to: '/dashboard' },
        { label: 'Página do veículo', to: '/v/demo-token' },
      ]"
    />

    <section class="page">
      <p class="eyebrow">Histórico digital automóvel</p>
      <h1 class="page-title">O teu carro.<br />Toda a sua história.</h1>
      <p class="lead">
        Uma plataforma para organizar o trabalho das oficinas e manter o histórico
        de manutenção de cada veículo ao longo do tempo — mesmo quando muda de oficina
        ou de proprietário.
      </p>

      <div class="card-grid">
        <article class="panel">
          <div class="empty-icon">⌂</div>
          <h2 class="section-heading">Painel da oficina</h2>
          <p class="note">
            Clientes, veículos, diagnósticos, orçamentos e ordens de serviço num único lugar.
          </p>
          <NuxtLink class="placeholder" to="/dashboard">Abrir demonstração →</NuxtLink>
        </article>
        <article class="panel">
          <div class="empty-icon">▦</div>
          <h2 class="section-heading">Histórico por QR Code</h2>
          <p class="note">
            Uma página digital por veículo, preparada para apresentar intervenções e relatórios.
          </p>
          <NuxtLink class="placeholder" to="/v/demo-token">
            Ver página demonstrativa →
          </NuxtLink>
        </article>
        <article class="panel">
          <div class="empty-icon">↗</div>
          <h2 class="section-heading">Histórico partilhado</h2>
          <p class="note">
            Intervenções de diferentes oficinas, sempre identificadas pela sua origem.
          </p>
          <span class="placeholder">Fundamento do produto</span>
        </article>
      </div>

      <p class="footer">
        CarroEmDia · Esqueleto de desenvolvimento · Não utilizar ainda com dados reais.
      </p>
    </section>
  </main>
</template>
