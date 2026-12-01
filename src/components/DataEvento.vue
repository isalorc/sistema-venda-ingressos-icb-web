<script setup lang="ts">
import { computed } from 'vue'
import { formatarData } from '@/utils/formato'

const props = defineProps<{ inicio: string; fim?: string | null }>()

// Apenas apresentação da hora local da API, sem Date ou conversão de fuso.
const mesmoDia = computed(() => !props.fim || props.inicio.slice(0, 10) === props.fim.slice(0, 10))
const data = computed(() =>
  mesmoDia.value
    ? formatarData(props.inicio)
    : `${formatarData(props.inicio)} a ${formatarData(props.fim ?? props.inicio)}`,
)
const horario = computed(() => {
  const inicio = props.inicio.slice(11, 16)
  if (!props.fim) return inicio
  const fim = props.fim.slice(11, 16)
  return mesmoDia.value ? `${inicio} às ${fim}` : `Início às ${inicio} · término às ${fim}`
})
</script>

<template>
  <div class="data-evento">
    <span
      ><i class="pi pi-calendar" aria-hidden="true"></i><span>{{ data }}</span></span
    >
    <span
      ><i class="pi pi-clock" aria-hidden="true"></i><span>{{ horario }}</span></span
    >
  </div>
</template>

<style scoped>
.data-evento {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2) var(--sp-4);
  font-size: var(--fs-sm);
  color: var(--cor-tinta-suave);
}
.data-evento > span {
  display: inline-flex;
  align-items: baseline;
  gap: var(--sp-2);
  min-width: 0;
}
.data-evento i {
  color: var(--cor-destaque);
  font-size: 0.875em;
  flex-shrink: 0;
}
</style>
