<script setup lang="ts">
import azul from '@/assets/institucional/banner-oracao-azul.webp'
import dourado from '@/assets/institucional/banner-oracao-dourado.webp'
import casa from '@/assets/institucional/casa-da-bencao.webp'
import marca from '@/assets/institucional/icb-santos-horizontal.webp'

defineProps<{ variante: 'azul' | 'dourado' | 'casa' | 'marca' }>()
const imagens = {
  azul: { src: azul, width: 205, height: 612 },
  dourado: { src: dourado, width: 202, height: 607 },
  casa: { src: casa, width: 500, height: 412 },
  marca: { src: marca, width: 440, height: 330 },
}
</script>

<template>
  <div class="institucional" :class="`institucional--${variante}`" aria-hidden="true">
    <img
      :src="imagens[variante].src"
      alt=""
      :width="imagens[variante].width"
      :height="imagens[variante].height"
      loading="lazy"
      decoding="async"
    />
  </div>
</template>

<style scoped>
.institucional {
  width: 100%;
  max-width: 205px;
  margin-inline: auto;
}
.institucional img {
  width: 100%;
  height: auto;
  object-fit: contain;
  border-radius: var(--raio-md);
}
.institucional--casa {
  max-width: 260px;
}
.institucional--marca {
  max-width: 160px;
}
</style>
