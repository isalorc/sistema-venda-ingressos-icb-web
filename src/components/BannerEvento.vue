<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import maosAzul from '@/assets/eventos/maos-erguidas-azul.webp'
import microfoneAzul from '@/assets/eventos/pregacao-microfone-azul.webp'

const props = withDefaults(
  defineProps<{
    src?: string | null
    eventoId?: number
    destaque?: boolean
  }>(),
  { src: null, eventoId: 0, destaque: false },
)

const falhou = ref(false)
const fallbackFalhou = ref(false)
const fonte = computed(() => props.src?.trim() || '')
const ilustrativo = computed(() => !fonte.value || falhou.value)
const fallback = computed(() => (props.eventoId % 2 === 0 ? maosAzul : microfoneAzul))

watch(
  fonte,
  () => {
    falhou.value = false
    fallbackFalhou.value = false
  },
  { flush: 'sync' },
)
</script>

<template>
  <div class="banner-evento" :class="{ 'banner-evento--destaque': destaque }">
    <img
      v-if="!ilustrativo"
      :key="fonte"
      :src="fonte"
      alt=""
      width="1672"
      height="941"
      :loading="destaque ? 'eager' : 'lazy'"
      decoding="async"
      @error="falhou = true"
    />
    <img
      v-else-if="!fallbackFalhou"
      :src="fallback"
      alt=""
      width="1672"
      height="941"
      :loading="destaque ? 'eager' : 'lazy'"
      decoding="async"
      @error="fallbackFalhou = true"
    />
    <span v-if="ilustrativo" class="banner-evento__legenda">Imagem ilustrativa</span>
  </div>
</template>

<style scoped>
.banner-evento {
  position: relative;
  isolation: isolate;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: linear-gradient(135deg, #163d63, #071b32);
}

.banner-evento img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.banner-evento--destaque {
  border-radius: var(--raio-lg);
}

.banner-evento__legenda {
  position: absolute;
  right: var(--sp-3);
  bottom: var(--sp-3);
  padding: var(--sp-1) var(--sp-2);
  border-radius: var(--raio-sm);
  color: #fff;
  background: #071b32e6;
  font-size: var(--fs-xs);
}
</style>
