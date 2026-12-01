<script setup lang="ts">
import ImagemInstitucional from '@/components/ImagemInstitucional.vue'
</script>

<template>
  <aside class="faixa-institucional" aria-label="CASA DA BÊNÇÃO — EXISTIMOS PARA TE AJUDAR!">
    <ImagemInstitucional class="faixa-institucional__imagem" variante="casa" />
  </aside>
</template>

<style scoped>
.faixa-institucional {
  display: grid;
  justify-items: center;
  padding: var(--sp-4);
  background: #07131d;
  border-radius: var(--raio-lg);
}

.faixa-institucional > .faixa-institucional__imagem {
  max-width: 25rem;
}

@media (max-width: 600px) {
  .faixa-institucional {
    padding: var(--sp-3);
  }
}
</style>
