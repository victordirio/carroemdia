<script setup lang="ts">
import AppHeader from '~/components/AppHeader.vue';

const route = useRoute();
const token = route.params.token;
</script>

<template>
  <main class="shell">
    <AppHeader badge="Histórico do veículo" :brand-link="false" />

    <section class="page">
      <p class="eyebrow">Página pública de demonstração</p>
      <h1 class="page-title">Histórico de manutenção</h1>
      <p class="lead">
        Esta página representa o destino de um QR Code colocado no veículo. Os dados reais serão
        carregados pela API depois de implementarmos o módulo de veículos e as regras de acesso.
      </p>
      <div class="card-grid">
        <article class="panel">
          <p class="metric-label">Veículo</p>
          <p class="metric-value">Por registar</p>
          <p class="note">Marca, modelo e ano serão apresentados aqui.</p>
        </article>
        <article class="panel">
          <p class="metric-label">Quilometragem</p>
          <p class="metric-value">— km</p>
          <p class="note">Última leitura registada.</p>
        </article>
        <article class="panel">
          <p class="metric-label">Intervenções</p>
          <p class="metric-value">0</p>
          <p class="note">Ainda não existem registos publicados.</p>
        </article>
      </div>
      <h2 class="section-heading">Registos de manutenção</h2>
      <div class="panel empty-state">
        <div class="empty-icon">▤</div>
        <strong>Ainda não existem intervenções publicadas.</strong>
        <p class="note">
          Quando uma oficina concluir uma ordem de serviço, o registo técnico e o respectivo
          relatório poderão aparecer nesta página.
        </p>
      </div>
      <p class="footer">
        Referência de demonstração: <code>{{ token }}</code>. Não contém dados reais do veículo.
      </p>
      <p class="note">
        Privacidade: dados pessoais do proprietário não devem ser mostrados nesta página pública.
      </p>
    </section>
  </main>
</template>
