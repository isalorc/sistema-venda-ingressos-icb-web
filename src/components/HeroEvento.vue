<script setup lang="ts">
import BannerEvento from '@/components/BannerEvento.vue'
import DataEvento from '@/components/DataEvento.vue'
import type { EventoDetalhe } from '@/types/api'

defineProps<{ evento: EventoDetalhe }>()
</script>

<template>
  <div class="hero-evento">
    <header class="hero-evento__faixa">
      <div class="hero-evento__ambiente" aria-hidden="true">
        <BannerEvento
          class="hero-evento__fundo"
          :src="evento.imagemUrl"
          :evento-id="evento.id"
          destaque
        />
        <div class="hero-evento__sombra"></div>
      </div>
      <div class="hero-evento__centro">
        <RouterLink :to="{ name: 'home' }" class="hero-evento__voltar">← Eventos</RouterLink>
        <div class="hero-evento__grade">
          <BannerEvento
            class="hero-evento__imagem"
            :src="evento.imagemUrl"
            :evento-id="evento.id"
            destaque
          />
          <div class="hero-evento__texto">
            <h1>{{ evento.nome }}</h1>
            <DataEvento :inicio="evento.dataHora" :fim="evento.dataFim" />
            <p v-if="evento.descricao" class="hero-evento__descricao">{{ evento.descricao }}</p>
          </div>
        </div>
      </div>
    </header>
    <!-- A reserva usa a mesma grade e 35% da proporção 16:9 da imagem. -->
    <div class="hero-evento__reserva" aria-hidden="true"></div>
  </div>
</template>

<style scoped>
.hero-evento {
  --hero-colunas: minmax(0, 0.95fr) minmax(0, 1.05fr);
  --hero-intervalo: var(--sp-7);
}
.hero-evento__faixa {
  position: relative;
  isolation: isolate;
  background: #102c42;
  color: #fff;
}
.hero-evento__ambiente {
  position: absolute;
  inset: 0;
  overflow: hidden;
  z-index: -1;
}
.hero-evento__fundo {
  position: absolute;
  inset: -32px;
  width: auto;
  height: auto;
  aspect-ratio: auto;
  filter: blur(24px);
  transform: scale(1.05);
}
.hero-evento__fundo :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.hero-evento__fundo :deep(.banner-evento__legenda) {
  visibility: hidden;
}
.hero-evento__sombra {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, #071b3280, #071b32df);
}
.hero-evento__centro,
.hero-evento__reserva {
  width: calc(100% - 2 * var(--sp-4));
  max-width: 1180px;
  margin-inline: auto;
}
.hero-evento__voltar {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  margin-block: var(--sp-3);
  color: #fff;
  font-size: var(--fs-sm);
  text-decoration: none;
}
.hero-evento__voltar:hover {
  text-decoration: underline;
}
.hero-evento__grade,
.hero-evento__reserva {
  display: grid;
  grid-template-columns: var(--hero-colunas);
  gap: var(--hero-intervalo);
}
.hero-evento__grade {
  align-items: end;
  padding-top: var(--sp-4);
}
.hero-evento__imagem {
  width: 100%;
  transform: translateY(35%);
  box-shadow: 0 16px 36px #071b3230;
  outline: 1px solid #ffffff38;
}
.hero-evento__texto {
  display: grid;
  gap: var(--sp-4);
  align-self: center;
  padding-bottom: var(--sp-6);
}
.hero-evento h1 {
  font-size: clamp(1.75rem, 3.4vw, 3rem);
  letter-spacing: -0.04em;
  text-wrap: balance;
  overflow-wrap: anywhere;
}
.hero-evento :deep(.data-evento),
.hero-evento :deep(.data-evento i) {
  color: #fff;
}
.hero-evento__descricao {
  font-size: var(--fs-sm);
  color: #e2ebf3;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.hero-evento__reserva::before {
  content: '';
  aspect-ratio: 16 / 3.15;
}
.hero-evento :focus-visible {
  outline: 2px solid #fff;
  outline-offset: 3px;
}
@media (max-width: 760px) {
  .hero-evento {
    --hero-colunas: minmax(0, 1fr);
    --hero-intervalo: var(--sp-5);
  }
  .hero-evento__texto {
    grid-row: 1;
    padding-bottom: 0;
  }
  .hero-evento__grade {
    padding-top: var(--sp-2);
  }
}
</style>
