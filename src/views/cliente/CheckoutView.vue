<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import DataEvento from '@/components/DataEvento.vue'
import ImagemInstitucional from '@/components/ImagemInstitucional.vue'
import { consultarEvento } from '@/services/eventos'
import { criarCompra } from '@/services/compras'
import { tratarErro } from '@/services/api'
import { useClienteStore } from '@/stores/cliente'
import { useCompraStore } from '@/stores/compra'
import { MAX_INGRESSOS_POR_PEDIDO } from '@/types/api'
import type { EventoDetalhe, Lote, MetodoPagamento, NovaCompra } from '@/types/api'
import { formatarDinheiro } from '@/utils/formato'

const props = defineProps<{ eventoId: string }>()
const route = useRoute()
const router = useRouter()
const compraStore = useCompraStore()
const cliente = useClienteStore()

const loteId = Number(route.query.loteId)

const evento = ref<EventoDetalhe | null>(null)
const lote = ref<Lote | null>(null)
const carregando = ref(true)
const erroCarga = ref('')

// Os nomes retirados da seleção continuam disponíveis como rascunho nesta tela.
const nomesParticipantes = ref<string[]>([''])
const quantidade = ref(1)
const participantes = computed(() => nomesParticipantes.value.slice(0, quantidade.value))
const recolhidos = ref<Record<number, boolean>>({})
const metodoPagamento = ref<MetodoPagamento>('PIX')

const erro = ref('')
const conflito = ref('')
const errosCampo = ref<Record<string, string>>({})
const errosParticipante = ref<Record<number, string>>({})
const enviando = ref(false)

const maximo = computed(() =>
  Math.max(1, Math.min(MAX_INGRESSOS_POR_PEDIDO, lote.value?.quantidadeDisponivel ?? 1)),
)
const total = computed(() => (lote.value?.preco ?? 0) * quantidade.value)

function definirQuantidade(nova: number) {
  const alvo = Math.min(Math.max(1, nova), maximo.value)
  while (nomesParticipantes.value.length < alvo) nomesParticipantes.value.push('')
  quantidade.value = alvo
  errosParticipante.value = {}
}

const voltarAoDetalhe = computed(() => ({
  name: 'evento-detalhe' as const,
  params: { eventoId: props.eventoId },
}))

async function carregar() {
  if (!Number.isInteger(loteId) || loteId <= 0) {
    router.replace(voltarAoDetalhe.value)
    return
  }
  carregando.value = true
  erroCarga.value = ''
  try {
    const detalhe = await consultarEvento(Number(props.eventoId))
    const encontrado = detalhe.lotes.find((l) => l.id === loteId)
    // Só o lote A_VENDA é comprável — se virou/cancelou, volta ao detalhe.
    if (!encontrado || detalhe.cancelado || encontrado.status !== 'A_VENDA') {
      router.replace(voltarAoDetalhe.value)
      return
    }
    evento.value = detalhe
    lote.value = encontrado
    // O primeiro ingresso já vem no nome de quem está comprando.
    const perfil = await cliente.carregarPerfil()
    if (perfil && !nomesParticipantes.value[0]) nomesParticipantes.value[0] = perfil.nome
  } catch (e) {
    erroCarga.value = tratarErro(e).mensagem
  } finally {
    carregando.value = false
  }
}

async function finalizar() {
  erro.value = ''
  conflito.value = ''
  errosCampo.value = {}
  errosParticipante.value = {}

  const nomes = participantes.value.map((n) => n.trim())
  nomes.forEach((n, i) => {
    if (!n) errosParticipante.value[i] = 'Informe o nome de quem vai usar este ingresso.'
  })
  const primeiroInvalido = nomes.findIndex((nome) => !nome)
  if (primeiroInvalido !== -1) {
    for (const indice of Object.keys(errosParticipante.value)) recolhidos.value[Number(indice)] = false
    await nextTick()
    document.getElementById(`participante-${primeiroInvalido}`)?.focus()
    return
  }

  enviando.value = true
  try {
    const dados: NovaCompra = {
      loteId,
      participantes: nomes,
      metodoPagamento: metodoPagamento.value,
    }
    const compra = await criarCompra(dados)
    compraStore.registrar({
      compra,
      nomeEvento: evento.value?.nome ?? '',
      nomeLote: lote.value?.nome ?? '',
      quantidade: nomes.length,
      metodoPagamento: metodoPagamento.value,
    })
    router.push({ name: 'pagamento' })
  } catch (e) {
    const { status, mensagem, camposInvalidos } = tratarErro(e)
    if (status === 409) {
      // Esgotou, virou de lote ou restam menos ingressos que o pedido.
      conflito.value = mensagem
    } else if (camposInvalidos.length) {
      for (const c of camposInvalidos) errosCampo.value[c.campo] = c.mensagem
    } else {
      erro.value = mensagem
    }
  } finally {
    enviando.value = false
  }
}

onMounted(carregar)
</script>

<template>
  <section class="jornada checkout pagina-ampla pilha">
    <RouterLink :to="voltarAoDetalhe" class="voltar">← Voltar ao evento</RouterLink>

    <p v-if="carregando" class="texto-muted">Carregando…</p>
    <p v-else-if="erroCarga" class="alerta alerta--erro">{{ erroCarga }}</p>

    <template v-else-if="evento && lote">
      <header class="pilha">
        <h1>Finalizar compra</h1>
        <div class="resumo">
          <strong>{{ evento.nome }}</strong>
          <DataEvento :inicio="evento.dataHora" :fim="evento.dataFim" />
          <span>{{ lote.nome }} — {{ formatarDinheiro(lote.preco) }}</span>
        </div>
      </header>

      <p v-if="conflito" class="alerta alerta--erro" role="alert">
        {{ conflito }}
        <RouterLink :to="voltarAoDetalhe">Ver os lotes do evento.</RouterLink>
      </p>
      <p v-else-if="erro" class="alerta alerta--erro" role="alert">{{ erro }}</p>

      <div class="checkout-conteudo">
        <form class="checkout-form pilha" novalidate @submit.prevent="finalizar">
          <div class="campo">
            <span class="grupo__rotulo" id="rotulo-quantidade">Quantidade de ingressos</span>
            <div class="quantidade" role="group" aria-labelledby="rotulo-quantidade">
              <button
                type="button"
                class="btn btn--secundario quantidade__botao"
                aria-label="Menos um ingresso"
                :disabled="enviando || quantidade <= 1"
                @click="definirQuantidade(quantidade - 1)"
              >
                −
              </button>
              <output class="quantidade__valor" aria-live="polite">{{ quantidade }}</output>
              <button
                type="button"
                class="btn btn--secundario quantidade__botao"
                aria-label="Mais um ingresso"
                :disabled="enviando || quantidade >= maximo"
                @click="definirQuantidade(quantidade + 1)"
              >
                +
              </button>
            </div>
            <span class="texto-muted dica">
              Até {{ maximo }} {{ maximo === 1 ? 'ingresso' : 'ingressos' }} por pedido.
            </span>
          </div>

          <fieldset class="campo grupo" :class="{ 'campo--erro': errosCampo.participantes }">
            <legend class="grupo__rotulo">Quem vai usar cada ingresso</legend>
            <div class="participantes">
              <div
                v-for="(nome, i) in participantes"
                :key="i"
                class="participante"
                :class="{ 'participante--recolhido': recolhidos[i] }"
              >
                <button
                  v-if="i > 0"
                  class="participante__alternar"
                  type="button"
                  :aria-expanded="!recolhidos[i]"
                  :aria-controls="`dados-participante-${i}`"
                  :disabled="enviando"
                  @click="recolhidos[i] = !recolhidos[i]"
                >
                  <strong>Ingresso {{ i + 1 }}</strong>
                  <span class="texto-muted">{{ nome.trim() ? 'Nome informado' : 'Nome pendente' }}</span>
                  <span class="participante__seta" aria-hidden="true"></span>
                </button>
                <div
                  :id="`dados-participante-${i}`"
                  class="campo participante__dados"
                  :class="{ 'campo--erro': errosParticipante[i] }"
                >
                  <label :for="`participante-${i}`">Ingresso {{ i + 1 }} — nome completo</label>
                  <input
                    :id="`participante-${i}`"
                    v-model="nomesParticipantes[i]"
                    type="text"
                    autocomplete="off"
                    required
                    :aria-invalid="errosParticipante[i] ? true : undefined"
                    :aria-describedby="errosParticipante[i] ? `erro-participante-${i}` : undefined"
                    :disabled="enviando"
                  />
                  <span v-if="errosParticipante[i]" :id="`erro-participante-${i}`" class="campo__erro">
                    {{ errosParticipante[i] }}
                  </span>
                </div>
              </div>
            </div>
            <span v-if="errosCampo.participantes" class="campo__erro">{{
              errosCampo.participantes
            }}</span>
          </fieldset>

          <fieldset class="campo grupo" :class="{ 'campo--erro': errosCampo.metodoPagamento }">
            <legend class="grupo__rotulo">Forma de pagamento</legend>
            <div class="opcoes">
              <label class="opcao">
                <input v-model="metodoPagamento" type="radio" name="metodo-pagamento" value="PIX" :disabled="enviando" />
                PIX
              </label>
              <label class="opcao">
                <input v-model="metodoPagamento" type="radio" name="metodo-pagamento" value="CARTAO" :disabled="enviando" />
                Cartão
              </label>
            </div>
            <span v-if="errosCampo.metodoPagamento" class="campo__erro">
              {{ errosCampo.metodoPagamento }}
            </span>
          </fieldset>

          <p class="texto-muted lgpd">
            Os nomes dos participantes são usados apenas para a identificação na entrada do evento.
          </p>

          <div class="checkout-acoes">
            <div class="total">
              <span>Total ({{ quantidade }} × {{ formatarDinheiro(lote.preco) }})</span>
              <strong>{{ formatarDinheiro(total) }}</strong>
            </div>
            <button type="submit" class="btn btn--primario" :disabled="enviando">
              {{ enviando ? 'Processando…' : 'Ir para o pagamento' }}
            </button>
          </div>
        </form>
        <aside class="checkout-institucional" aria-label="Identidade institucional da ICB Santos">
          <ImagemInstitucional variante="dourado" />
        </aside>
      </div>
    </template>
  </section>
</template>

<style scoped>
.checkout {
  --largura-pagina: 1120px;
  /* .jornada usa 100%: sem isto, o conteúdo encosta na borda em telas estreitas. */
  width: calc(100% - 2 * var(--sp-4));
  max-width: var(--largura-pagina);
}
.checkout-conteudo {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 240px;
  gap: var(--sp-6);
  align-items: start;
}
.checkout-institucional {
  padding: var(--sp-4);
  background: #061320;
  border-radius: var(--raio-lg);
  position: sticky;
  top: var(--sp-5);
}
@media (max-width: 900px) {
  .checkout-conteudo {
    grid-template-columns: minmax(0, 1fr);
  }
  .checkout-institucional {
    display: none;
  }
}
.resumo {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
}

form {
  display: flex;
  flex-direction: column;
  gap: var(--sp-5);
  min-width: 0;
  width: 100%;
  padding: var(--sp-5);
  background: var(--cor-superficie);
  border: 1px solid var(--cor-borda);
  border-radius: var(--raio-lg);
  box-shadow: var(--sombra-1);
}

.checkout-form > * + * {
  margin-top: 0;
}

.checkout-form button[type='submit'] {
  width: 100%;
}

.grupo {
  border: 0;
  padding: 0;
  margin: 0;
  min-width: 0;
}

.grupo__rotulo {
  padding: 0;
  font-size: var(--fs-sm);
  font-weight: 600;
}

.grupo > legend {
  margin-bottom: var(--sp-3);
}

.opcoes {
  display: flex;
  gap: var(--sp-2);
  margin-top: var(--sp-2);
}

.opcao {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  padding: var(--sp-3);
  border: 1px solid var(--cor-borda-forte);
  border-radius: var(--raio-sm);
  cursor: pointer;
}

.opcao input {
  margin: 0;
  accent-color: var(--cor-destaque);
  width: 18px;
  height: 18px;
}

.opcao:has(input:checked) {
  border-color: var(--cor-destaque);
  box-shadow: inset 0 0 0 1px var(--cor-destaque);
  background: var(--cor-destaque-fundo);
}

.opcao:has(input:focus-visible) {
  outline: 2px solid var(--cor-destaque);
  outline-offset: 3px;
}

.lgpd,
.dica {
  font-size: var(--fs-xs);
}

.quantidade {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.quantidade__botao {
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  font-size: var(--fs-lg);
}

.quantidade__valor {
  min-width: 2ch;
  font-size: var(--fs-lg);
  font-weight: 600;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.participantes {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  margin-top: var(--sp-2);
}

.participante__alternar {
  display: none;
}

.checkout-acoes {
  display: grid;
  gap: var(--sp-2);
}

.total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sp-3);
  padding: var(--sp-4);
  border: 1px solid var(--cor-destaque-borda);
  border-radius: var(--raio-md);
  background: var(--cor-destaque-fundo);
  flex-wrap: wrap;
}

.total strong {
  font-size: var(--fs-xl);
  color: var(--cor-destaque);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 520px) {
  form {
    padding: var(--sp-4);
    gap: var(--sp-4);
  }
  .participantes {
    gap: var(--sp-2);
  }
  .participante__alternar {
    display: flex;
    align-items: center;
    gap: var(--sp-2);
    width: 100%;
    min-height: 44px;
    padding: var(--sp-2) var(--sp-3);
    border: 1px solid var(--cor-borda-forte);
    border-radius: var(--raio-sm);
    background: var(--cor-superficie);
    color: var(--cor-destaque);
    font: inherit;
    font-size: var(--fs-sm);
    text-align: left;
    cursor: pointer;
  }
  .participante__alternar:focus-visible {
    outline: 2px solid var(--cor-destaque);
    outline-offset: 2px;
  }
  .participante__seta {
    width: 0.45rem;
    height: 0.45rem;
    flex: none;
    margin-inline-start: auto;
    border-inline-end: 2px solid currentColor;
    border-block-end: 2px solid currentColor;
    transform: rotate(225deg);
  }
  .participante--recolhido .participante__seta {
    transform: rotate(45deg);
  }
  .participante__alternar + .participante__dados {
    margin-top: var(--sp-2);
  }
  .participante--recolhido .participante__dados {
    display: none;
  }
  .total {
    padding: var(--sp-3);
  }
  .opcoes {
    flex-wrap: wrap;
  }
  .opcao {
    min-width: 100px;
  }
}
</style>
