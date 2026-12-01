<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import BannerEvento from '@/components/BannerEvento.vue'
import DataEvento from '@/components/DataEvento.vue'
import type { EventoResumo } from '@/types/api'

const props = defineProps<{ eventos: readonly EventoResumo[] }>()
const indice = ref(0)
const pausado = ref(false)
const sobre = ref(false)
const foco = ref(false)
const reduzido = ref(false)
const oculto = ref(false)
const montado = ref(false)
const atual = computed(() => props.eventos[indice.value])
const varios = computed(() => props.eventos.length > 1)
const rodando = computed(
  () =>
    montado.value &&
    varios.value &&
    !pausado.value &&
    !sobre.value &&
    !foco.value &&
    !reduzido.value &&
    !oculto.value,
)
let timer: ReturnType<typeof setTimeout> | undefined
let media: MediaQueryList | undefined

function limpar() {
  if (timer !== undefined) clearTimeout(timer)
  timer = undefined
}

function agendar() {
  limpar()
  if (!rodando.value) return
  timer = setTimeout(() => {
    indice.value = (indice.value + 1) % props.eventos.length
    agendar()
  }, 6000)
}

function selecionar(posicao: number) {
  pausado.value = true
  indice.value = (posicao + props.eventos.length) % props.eventos.length
}

function sairDoFoco(event: FocusEvent) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null))
    foco.value = false
}

function movimento() {
  reduzido.value = media?.matches ?? false
}

function visibilidade() {
  oculto.value = document.hidden
}

watch(rodando, agendar)
watch(
  () => props.eventos,
  () => {
    indice.value = 0
    agendar()
  },
)

onMounted(() => {
  media = window.matchMedia('(prefers-reduced-motion: reduce)')
  movimento()
  visibilidade()
  media.addEventListener('change', movimento)
  document.addEventListener('visibilitychange', visibilidade)
  montado.value = true
})

onUnmounted(() => {
  limpar()
  media?.removeEventListener('change', movimento)
  document.removeEventListener('visibilitychange', visibilidade)
})
</script>

<template>
  <section
    v-if="atual"
    class="carrossel"
    aria-roledescription="carrossel"
    aria-label="Eventos em destaque"
    @mouseenter="sobre = true"
    @mouseleave="sobre = false"
    @focusin="foco = true"
    @focusout="sairDoFoco"
    @pointerdown="$event.pointerType === 'touch' && (pausado = true)"
  >
    <Transition name="destaque" mode="out-in">
      <div
        :key="atual.id"
        class="carrossel__slide"
        role="group"
        aria-roledescription="slide"
        :aria-label="`${indice + 1} de ${eventos.length}`"
      >
        <div class="carrossel__texto">
          <p class="carrossel__origem">Evento em destaque</p>
          <h2>{{ atual.nome }}</h2>
          <DataEvento :inicio="atual.dataHora" :fim="atual.dataFim" />
          <p v-if="atual.descricao" class="carrossel__descricao">{{ atual.descricao }}</p>
          <RouterLink
            class="btn btn--secundario carrossel__acao"
            :to="{ name: 'evento-detalhe', params: { eventoId: String(atual.id) } }"
            :aria-label="`Ver evento: ${atual.nome}`"
            >Ver evento <i class="pi pi-arrow-right" aria-hidden="true"></i
          ></RouterLink>
        </div>
        <BannerEvento
          class="carrossel__imagem"
          :src="atual.imagemUrl"
          :evento-id="atual.id"
          destaque
        />
      </div>
    </Transition>

    <div v-if="varios" class="carrossel__controles">
      <div class="carrossel__setas">
        <button type="button" aria-label="Evento anterior" @click="selecionar(indice - 1)">
          <i class="pi pi-arrow-left" aria-hidden="true"></i>
        </button>
        <button type="button" aria-label="Próximo evento" @click="selecionar(indice + 1)">
          <i class="pi pi-arrow-right" aria-hidden="true"></i>
        </button>
      </div>
      <div class="carrossel__indicadores" aria-label="Escolher evento em destaque">
        <button
          v-for="(evento, posicao) in eventos"
          :key="evento.id"
          type="button"
          :aria-label="`Ir para evento ${posicao + 1}: ${evento.nome}`"
          :aria-current="posicao === indice ? 'true' : undefined"
          @click="selecionar(posicao)"
        >
          <span></span>
        </button>
      </div>
      <button
        v-if="!reduzido"
        class="carrossel__rotacao"
        type="button"
        :aria-label="pausado ? 'Retomar rotação automática' : 'Pausar rotação automática'"
        @click="pausado = !pausado"
      >
        <i :class="pausado ? 'pi pi-play' : 'pi pi-pause'" aria-hidden="true"></i>
      </button>
    </div>
    <p class="visualmente-oculto" :aria-live="rodando ? 'off' : 'polite'" aria-atomic="true">
      Evento {{ indice + 1 }} de {{ eventos.length }}: {{ atual.nome }}
    </p>
  </section>
  <div v-else class="carrossel-vazio" role="status">
    <i class="pi pi-calendar" aria-hidden="true"></i>
    <h2>Nenhum evento à venda no momento.</h2>
    <p class="texto-muted">Os próximos eventos aparecerão aqui assim que estiverem disponíveis.</p>
  </div>
</template>

<style scoped>
.carrossel {
  padding: clamp(24px, 3.6vw, 52px);
  border-radius: var(--raio-lg);
  background: var(--cor-destaque-hover);
  color: #fff;
  overflow: hidden;
}
.carrossel__slide {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  align-items: center;
  gap: var(--sp-7);
  min-height: 320px;
}
.carrossel__texto {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--sp-4);
  min-width: 0;
}
.carrossel__origem {
  font-size: var(--fs-xs);
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: #c6d9e8;
}
.carrossel h2 {
  font-size: clamp(1.75rem, 3vw, 3rem);
  letter-spacing: -0.035em;
  overflow-wrap: anywhere;
}
.carrossel :deep(.data-evento),
.carrossel :deep(.data-evento i) {
  color: #dbe8f2;
}
.carrossel__descricao {
  color: #dbe8f2;
  font-size: var(--fs-sm);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.carrossel__acao {
  color: var(--cor-destaque-hover);
}
.carrossel__imagem {
  width: 100%;
  min-width: 0;
}
.carrossel__controles {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  margin-top: var(--sp-5);
}
.carrossel__setas,
.carrossel__indicadores {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-2);
}
.carrossel__rotacao {
  opacity: 0.75;
}
.carrossel__controles button {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  width: 44px;
  min-height: 44px;
  padding: 0;
  border: 1px solid #718ba1;
  border-radius: 50%;
  background: transparent;
  color: #fff;
  cursor: pointer;
}
.carrossel__indicadores {
  gap: 0;
  justify-content: center;
}
.carrossel__indicadores button {
  border: 0;
  width: 36px;
}
.carrossel__indicadores span {
  width: 8px;
  height: 8px;
  border: 1px solid #c6d9e8;
  border-radius: 50%;
}
.carrossel__indicadores [aria-current='true'] span {
  background: #fff;
  border-color: #fff;
  width: 11px;
  height: 11px;
}
.carrossel__controles button:hover {
  background: #ffffff1a;
}
.carrossel :focus-visible {
  outline: 2px solid #fff;
  outline-offset: 3px;
}
.carrossel-vazio {
  text-align: center;
  padding: var(--sp-7) var(--sp-4);
  border: 1px dashed var(--cor-borda-forte);
  border-radius: var(--raio-lg);
}
.carrossel-vazio > * + * {
  margin-top: var(--sp-3);
}
.carrossel-vazio i {
  font-size: var(--fs-xl);
  color: var(--cor-destaque);
}
.carrossel-vazio h2 {
  font-size: var(--fs-lg);
}
.destaque-enter-active,
.destaque-leave-active {
  transition: opacity 0.2s ease;
}
.destaque-enter-from,
.destaque-leave-to {
  opacity: 0;
}
@media (max-width: 760px) {
  .carrossel {
    padding: var(--sp-5);
  }
  .carrossel__slide {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--sp-5);
  }
  .carrossel__imagem {
    grid-row: 1;
  }
}
@media (max-width: 380px) {
  .carrossel {
    padding: var(--sp-4);
  }
  .carrossel__controles {
    gap: var(--sp-1);
    flex-wrap: wrap;
  }
  .carrossel__setas {
    gap: var(--sp-1);
  }
  .carrossel__indicadores button {
    width: 30px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .destaque-enter-active,
  .destaque-leave-active {
    transition: none;
  }
}
</style>
