<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import HeroEvento from '@/components/HeroEvento.vue'
import DataEvento from '@/components/DataEvento.vue'
import { formatarDisponibilidade } from '@/utils/disponibilidade'
import { consultarEvento } from '@/services/eventos'
import { tratarErro } from '@/services/api'
import type { EventoDetalhe, Lote } from '@/types/api'
import { formatarData, formatarDinheiro } from '@/utils/formato'

const props = defineProps<{ eventoId: string }>()
const router = useRouter()

const evento = ref<EventoDetalhe | null>(null)
const carregando = ref(true)
const erro = ref('')
const naoEncontrado = ref(false)

const loteSelecionadoId = ref<number | null>(null)

/** Só o lote A_VENDA pode ser comprado (virada de lote). */
function loteCompravel(lote: Lote): boolean {
  return lote.status === 'A_VENDA'
}

const temLoteAVenda = computed(() => (evento.value?.lotes ?? []).some(loteCompravel))

/** Etiqueta exibida à direita de cada lote conforme o status. */
function etiquetaLote(lote: Lote): string {
  switch (lote.status) {
    case 'A_VENDA':
      return formatarDisponibilidade(lote.quantidadeDisponivel)
    case 'AGENDADO':
      return lote.inicioVendas ? `Abre em ${formatarData(lote.inicioVendas)}` : 'Em breve'
    case 'ENCERRADO':
      return 'Vendas encerradas'
    case 'ESGOTADO':
      return 'Esgotado'
    case 'NA_FILA':
      return 'Próximo lote'
    default:
      return ''
  }
}

/** Aviso quando não há lote à venda (e o evento não está cancelado). */
const avisoSemVenda = computed(() => {
  const lotes = evento.value?.lotes ?? []
  if (lotes.some((l) => l.status === 'AGENDADO')) {
    return 'As vendas deste evento ainda não começaram.'
  }
  return 'As vendas deste evento foram encerradas.'
})

async function carregar() {
  carregando.value = true
  erro.value = ''
  naoEncontrado.value = false
  try {
    evento.value = await consultarEvento(Number(props.eventoId))
  } catch (e) {
    const tratado = tratarErro(e)
    if (tratado.status === 404) naoEncontrado.value = true
    else erro.value = tratado.mensagem
  } finally {
    carregando.value = false
  }
}

function continuar() {
  if (loteSelecionadoId.value === null) return
  router.push({
    name: 'checkout',
    params: { eventoId: props.eventoId },
    query: { loteId: String(loteSelecionadoId.value) },
  })
}

onMounted(carregar)
</script>

<template>
  <section class="evento-detalhe">
    <div
      v-if="!evento || carregando || erro || naoEncontrado"
      class="container evento-estado pilha"
    >
      <RouterLink :to="{ name: 'home' }" class="voltar">← Eventos</RouterLink>

      <p v-if="carregando" class="texto-muted">Carregando…</p>
      <p v-else-if="naoEncontrado" class="alerta alerta--erro">Evento não encontrado.</p>
      <p v-else-if="erro" class="alerta alerta--erro">{{ erro }}</p>
    </div>

    <template v-else-if="evento">
      <HeroEvento :evento="evento" />

      <div class="evento-conteudo container">
        <section class="evento-descricao pilha">
          <h2>{{ evento.descricao ? 'Sobre o evento' : 'Data e horário' }}</h2>
          <p v-if="evento.descricao">{{ evento.descricao }}</p>
          <DataEvento v-else :inicio="evento.dataHora" :fim="evento.dataFim" />
        </section>

        <p v-if="evento.cancelado" class="alerta alerta--erro">
          As vendas deste evento foram encerradas.
        </p>

        <form v-else class="ingressos pilha" @submit.prevent="continuar">
          <div class="pilha">
            <h2>Escolha o ingresso</h2>
            <p class="texto-muted ingressos__orientacao">
              Selecione um lote para continuar sua compra.
            </p>
          </div>

          <p v-if="!temLoteAVenda" class="alerta alerta--erro">{{ avisoSemVenda }}</p>

          <fieldset v-if="evento.lotes.length" class="lotes">
            <legend class="visualmente-oculto">Lotes do evento</legend>
            <label
              v-for="lote in evento.lotes"
              :key="lote.id"
              class="lote"
              :class="{ 'lote--desabilitado': !loteCompravel(lote) }"
            >
              <input
                v-model="loteSelecionadoId"
                type="radio"
                name="lote"
                :value="lote.id"
                :disabled="!loteCompravel(lote)"
              />
              <span class="lote__nome">{{ lote.nome }}</span>
              <span class="lote__preco">{{ formatarDinheiro(lote.preco) }}</span>
              <span class="lote__estoque texto-muted">{{ etiquetaLote(lote) }}</span>
            </label>
          </fieldset>

          <div v-if="temLoteAVenda">
            <button type="submit" class="btn btn--primario" :disabled="loteSelecionadoId === null">
              Continuar
            </button>
          </div>
        </form>
      </div>
    </template>
  </section>
</template>

<style scoped>
.evento-estado {
  padding-block: var(--sp-6);
}
h2 {
  font-size: var(--fs-lg);
}
.voltar {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  font-size: var(--fs-sm);
  color: var(--cor-muted);
  text-decoration: none;
}
.voltar:hover {
  text-decoration: underline;
}
.evento-conteudo {
  width: calc(100% - 2 * var(--sp-4));
  max-width: 1180px;
  padding-inline: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(320px, 0.85fr);
  gap: var(--sp-7);
  align-items: start;
  margin-top: var(--sp-7);
}
.evento-descricao {
  padding-block: var(--sp-4);
}
.evento-descricao p {
  white-space: pre-line;
  overflow-wrap: anywhere;
  color: var(--cor-tinta-suave);
}
.ingressos {
  min-width: 0;
  padding: var(--sp-5);
  border: 1px solid var(--cor-borda);
  border-radius: var(--raio-lg);
  background: var(--cor-superficie);
  box-shadow: var(--sombra-1);
}
.ingressos__orientacao {
  font-size: var(--fs-sm);
}
.lotes {
  border: 0;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  min-width: 0;
}
.lote {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  grid-template-areas: 'radio nome preco' 'radio estoque estoque';
  align-items: center;
  gap: var(--sp-2) var(--sp-3);
  padding: var(--sp-4);
  border: 1px solid var(--cor-borda-forte);
  border-radius: var(--raio-md);
  cursor: pointer;
}
.lote:not(.lote--desabilitado):hover {
  background: var(--cor-destaque-fundo);
  border-color: var(--cor-destaque-borda);
}
.lote:has(input:checked) {
  border-color: var(--cor-destaque);
  box-shadow: inset 0 0 0 1px var(--cor-destaque);
  background: var(--cor-destaque-fundo);
}
.lote:has(input:focus-visible) {
  outline: 2px solid var(--cor-destaque);
  outline-offset: 3px;
}
.lote--desabilitado {
  cursor: not-allowed;
  color: var(--cor-muted);
  background: var(--cor-fundo);
  border-color: var(--cor-borda);
}
.lote input {
  grid-area: radio;
  width: 18px;
  height: 18px;
  accent-color: var(--cor-destaque);
}
.lote__nome {
  grid-area: nome;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.lote__preco {
  grid-area: preco;
  font-weight: 600;
}
.lote__estoque {
  grid-area: estoque;
  font-size: var(--fs-xs);
}
.ingressos .btn {
  width: 100%;
  min-height: 44px;
}
@media (max-width: 760px) {
  .evento-conteudo {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--sp-6);
    margin-top: var(--sp-6);
  }
}
@media (max-width: 380px) {
  .ingressos {
    padding: var(--sp-4);
  }
  .lote {
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-areas: 'radio nome' 'radio preco' 'radio estoque';
  }
}
</style>
