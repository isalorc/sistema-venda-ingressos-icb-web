<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import BannerEvento from '@/components/BannerEvento.vue'
import DataEvento from '@/components/DataEvento.vue'
import { useNotificacoes } from '@/stores/notificacoes'
import {
  cancelarEvento,
  encerrarLote,
  excluirEvento,
  excluirLote,
  listarEventos,
} from '@/services/admin'
import { consultarEvento } from '@/services/eventos'
import { tratarErro } from '@/services/api'
import type { EventoAdmin, EventoDetalhe, Lote } from '@/types/api'
import { formatarData, formatarDinheiro } from '@/utils/formato'

const props = defineProps<{ eventoId: string }>()
const eventoId = computed(() => Number(props.eventoId))

const router = useRouter()
const toast = useNotificacoes()

const evento = ref<EventoDetalhe | null>(null)
/** Totais do evento: o detalhe só traz o que resta de cada lote. */
const resumo = ref<EventoAdmin | null>(null)
const carregando = ref(true)
const erro = ref('')

/** Confirmação inline: qual ação destrutiva está aguardando "confirmar". */
type Confirmacao =
  | { tipo: 'cancelar-evento' }
  | { tipo: 'excluir-evento' }
  | { tipo: 'encerrar-lote'; loteId: number }
  | { tipo: 'excluir-lote'; loteId: number }

const confirmando = ref<Confirmacao | null>(null)
const processando = ref(false)

const ingressosDisponiveis = computed(() =>
  (evento.value?.lotes ?? []).reduce((total, lote) => total + lote.quantidadeDisponivel, 0),
)

const ocupados = computed(() =>
  resumo.value ? resumo.value.ingressosTotais - resumo.value.ingressosDisponiveis : 0,
)
const ocupacao = computed(() =>
  resumo.value?.ingressosTotais
    ? Math.round((ocupados.value / resumo.value.ingressosTotais) * 100)
    : 0,
)
const loteAtivo = computed(() => evento.value?.lotes.find((l) => l.status === 'A_VENDA'))

const situacao = computed(() => {
  if (!evento.value) return null
  if (evento.value.cancelado) return { texto: 'Cancelado', tom: 'erro' }
  if (resumo.value?.jaOcorreu) return { texto: 'Já ocorreu', tom: 'neutro' }
  if (loteAtivo.value) return { texto: 'À venda', tom: 'sucesso' }
  if (evento.value.lotes.some((l) => l.status === 'AGENDADO')) {
    return { texto: 'Vendas agendadas', tom: 'aviso' }
  }
  return { texto: 'Sem ingressos à venda', tom: 'neutro' }
})

function tomDoLote(lote: Lote): string {
  if (lote.status === 'A_VENDA') return 'sucesso'
  return lote.status === 'AGENDADO' ? 'aviso' : 'neutro'
}

const ROTULO_STATUS_LOTE: Record<Lote['status'], string> = {
  A_VENDA: 'À venda',
  AGENDADO: 'Agendado',
  ENCERRADO: 'Encerrado',
  ESGOTADO: 'Esgotado',
  NA_FILA: 'Na fila',
}

function rotuloStatusLote(lote: Lote): string {
  if (lote.status === 'AGENDADO' && lote.inicioVendas) {
    return `Agendado — abre ${formatarData(lote.inicioVendas)}`
  }
  return ROTULO_STATUS_LOTE[lote.status]
}

/** Lote finalizado (encerrado ou esgotado): linha em cor mais clara. */
function loteFinalizado(lote: Lote): boolean {
  return lote.status === 'ENCERRADO' || lote.status === 'ESGOTADO'
}

async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    const [detalhe, todos] = await Promise.all([
      consultarEvento(eventoId.value),
      // Só alimenta os indicadores: se falhar, a página abre sem eles.
      listarEventos().catch((): EventoAdmin[] => []),
    ])
    evento.value = detalhe
    resumo.value = todos.find((e) => e.id === detalhe.id) ?? null
  } catch (e) {
    erro.value = tratarErro(e).mensagem
  } finally {
    carregando.value = false
  }
}

function confirmandoLote(tipo: 'encerrar-lote' | 'excluir-lote', loteId: number): boolean {
  const alvo = confirmando.value
  return alvo?.tipo === tipo && alvo.loteId === loteId
}

function podeEncerrar(lote: Lote): boolean {
  return lote.status === 'A_VENDA' || lote.status === 'NA_FILA'
}

/** O que acontece com as vendas do evento depois de encerrar este lote. */
function efeitoDeEncerrar(lote: Lote): string {
  if (lote.status === 'NA_FILA') return 'Ele sai da fila e não chega a vender.'
  const proximo = evento.value?.lotes.find((l) => l.status === 'NA_FILA')
  return proximo
    ? `"${proximo.nome}" (${formatarDinheiro(proximo.preco)}) começa a vender em seguida.`
    : 'Não há outro lote na fila: o evento fica sem ingressos à venda.'
}

async function confirmar() {
  const alvo = confirmando.value
  if (!alvo) return
  processando.value = true
  try {
    if (alvo.tipo === 'cancelar-evento') {
      await cancelarEvento(eventoId.value)
      toast.add({ severity: 'success', summary: 'Evento cancelado', life: 3000 })
      confirmando.value = null
      await carregar()
    } else if (alvo.tipo === 'excluir-evento') {
      await excluirEvento(eventoId.value)
      toast.add({ severity: 'success', summary: 'Evento excluído', life: 3000 })
      router.push({ name: 'admin-eventos' })
    } else if (alvo.tipo === 'encerrar-lote') {
      evento.value = await encerrarLote(eventoId.value, alvo.loteId)
      toast.add({ severity: 'success', summary: 'Vendas do lote encerradas', life: 3000 })
      confirmando.value = null
    } else {
      await excluirLote(eventoId.value, alvo.loteId)
      toast.add({ severity: 'success', summary: 'Lote excluído', life: 3000 })
      confirmando.value = null
      await carregar()
    }
  } catch (e) {
    toast.add({
      severity: 'error',
      summary: 'Não foi possível concluir',
      detail: tratarErro(e).mensagem,
      life: 5000,
    })
  } finally {
    processando.value = false
  }
}

onMounted(carregar)
</script>

<template>
  <section class="detalhe">
    <RouterLink :to="{ name: 'admin-eventos' }" class="voltar">← Eventos</RouterLink>

    <p v-if="carregando" class="texto-muted">Carregando…</p>
    <p v-else-if="erro" class="alerta alerta--erro">{{ erro }}</p>

    <template v-else-if="evento">
      <header class="quadro capa">
        <BannerEvento :src="evento.imagemUrl" :evento-id="evento.id" class="capa__imagem" />
        <div class="capa__dados">
          <span v-if="situacao" class="selo" :class="`selo--${situacao.tom}`">
            {{ situacao.texto }}
          </span>
          <h1>{{ evento.nome }}</h1>
          <DataEvento :inicio="evento.dataHora" :fim="evento.dataFim" />
          <p v-if="evento.descricao" class="texto-muted">{{ evento.descricao }}</p>
          <div class="capa__acoes">
            <RouterLink
              :to="{ name: 'admin-inscritos', params: { eventoId: String(evento.id) } }"
              class="btn btn--primario"
            >
              Ver inscritos
            </RouterLink>
            <RouterLink
              v-if="!evento.cancelado"
              :to="{ name: 'admin-evento-editar', params: { eventoId: String(evento.id) } }"
              class="btn btn--secundario"
            >
              Editar evento
            </RouterLink>
          </div>
        </div>
      </header>

      <dl class="indicadores">
        <div v-if="resumo && resumo.ingressosTotais > 0" class="quadro">
          <dt>Ocupação</dt>
          <dd class="indicador__valor">{{ ocupacao }}%</dd>
          <dd class="ocupacao__barra" aria-hidden="true">
            <span :style="{ width: `${ocupacao}%` }"></span>
          </dd>
        </div>
        <div v-if="resumo && resumo.ingressosTotais > 0" class="quadro">
          <dt>Vendidos ou reservados</dt>
          <dd class="indicador__valor">{{ ocupados }}</dd>
          <dd class="indicador__detalhe">de {{ resumo.ingressosTotais }} ingressos</dd>
        </div>
        <div class="quadro">
          <dt>Ingressos restantes</dt>
          <dd class="indicador__valor">{{ ingressosDisponiveis }}</dd>
          <dd class="indicador__detalhe">
            em {{ evento.lotes.length }} {{ evento.lotes.length === 1 ? 'lote' : 'lotes' }}
          </dd>
        </div>
        <div class="quadro">
          <dt>Vendendo agora</dt>
          <dd class="indicador__valor">
            {{ loteAtivo ? formatarDinheiro(loteAtivo.preco) : '—' }}
          </dd>
          <dd class="indicador__detalhe">{{ loteAtivo?.nome ?? 'nenhum lote à venda' }}</dd>
        </div>
      </dl>

      <section class="quadro">
        <div class="cabecalho-secao">
          <h2>Lotes</h2>
          <RouterLink
            v-if="!evento.cancelado"
            :to="{ name: 'admin-lote-novo', params: { eventoId: String(evento.id) } }"
            class="btn btn--secundario"
          >
            Adicionar lote
          </RouterLink>
        </div>

        <div v-if="evento.lotes.length" class="tabela-rolagem">
          <table class="tabela">
            <thead>
              <tr>
                <th>Lote</th>
                <th>Status</th>
                <th class="numero">Preço</th>
                <th class="numero">Restantes</th>
                <th><span class="visualmente-oculto">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              <template v-for="lote in evento.lotes" :key="lote.id">
                <tr :class="{ 'linha--finalizada': loteFinalizado(lote) }">
                  <td class="lote__nome">{{ lote.nome }}</td>
                  <td>
                    <span class="selo" :class="`selo--${tomDoLote(lote)}`">
                      {{ rotuloStatusLote(lote) }}
                    </span>
                  </td>
                  <td class="numero">{{ formatarDinheiro(lote.preco) }}</td>
                  <td class="numero">{{ lote.quantidadeDisponivel }}</td>
                  <td class="acoes-linha">
                    <RouterLink
                      v-if="!evento.cancelado"
                      :to="{
                        name: 'admin-lote-editar',
                        params: { eventoId: String(evento.id), loteId: String(lote.id) },
                      }"
                    >
                      Editar
                    </RouterLink>
                    <button
                      v-if="podeEncerrar(lote)"
                      type="button"
                      class="link-acao"
                      @click="confirmando = { tipo: 'encerrar-lote', loteId: lote.id }"
                    >
                      Encerrar
                    </button>
                    <button
                      type="button"
                      class="link-acao link-acao--perigo"
                      @click="confirmando = { tipo: 'excluir-lote', loteId: lote.id }"
                    >
                      Excluir
                    </button>
                  </td>
                </tr>
                <tr v-if="confirmandoLote('encerrar-lote', lote.id)">
                  <td colspan="5">
                    <div class="confirmacao alerta alerta--aviso">
                      <span>
                        Encerrar as vendas de "{{ lote.nome }}" agora? {{ efeitoDeEncerrar(lote) }}
                        Ingressos já vendidos ou reservados continuam valendo.
                      </span>
                      <div class="confirmacao__acoes">
                        <button
                          type="button"
                          class="btn btn--secundario"
                          :disabled="processando"
                          @click="confirmando = null"
                        >
                          Voltar
                        </button>
                        <button
                          type="button"
                          class="btn btn--primario"
                          :disabled="processando"
                          @click="confirmar"
                        >
                          {{ processando ? 'Encerrando…' : 'Encerrar lote' }}
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
                <tr v-if="confirmandoLote('excluir-lote', lote.id)">
                  <td colspan="5">
                    <div class="confirmacao alerta alerta--erro">
                      <span>
                        Excluir "{{ lote.nome }}" e seus ingressos? Só é possível se nenhum ingresso
                        do lote foi vendido ou reservado.
                      </span>
                      <div class="confirmacao__acoes">
                        <button
                          type="button"
                          class="btn btn--secundario"
                          :disabled="processando"
                          @click="confirmando = null"
                        >
                          Voltar
                        </button>
                        <button
                          type="button"
                          class="btn btn--perigo"
                          :disabled="processando"
                          @click="confirmar"
                        >
                          {{ processando ? 'Excluindo…' : 'Confirmar exclusão' }}
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <p v-else class="texto-muted vazio">
          Nenhum lote cadastrado. Sem lote o evento não vende ingressos.
        </p>
      </section>

      <section class="quadro encerramento">
        <h2>Cancelar ou excluir</h2>
        <div v-if="!evento.cancelado" class="encerramento__opcao">
          <p>
            <strong>Cancelar evento</strong>
            <span class="texto-muted">
              Sai do site e para de vender. Pedidos e ingressos já feitos permanecem.
            </span>
          </p>
          <button
            v-if="confirmando?.tipo !== 'cancelar-evento'"
            type="button"
            class="btn btn--perigo"
            @click="confirmando = { tipo: 'cancelar-evento' }"
          >
            Cancelar evento
          </button>
          <div v-else class="confirmacao__acoes">
            <button
              type="button"
              class="btn btn--secundario"
              :disabled="processando"
              @click="confirmando = null"
            >
              Voltar
            </button>
            <button
              type="button"
              class="btn btn--perigo"
              :disabled="processando"
              @click="confirmar"
            >
              {{ processando ? 'Cancelando…' : 'Confirmar cancelamento' }}
            </button>
          </div>
        </div>
        <div class="encerramento__opcao">
          <p>
            <strong>Excluir evento</strong>
            <span class="texto-muted">
              Apaga lotes e ingressos para sempre. Só se nenhum ingresso foi vendido ou reservado.
            </span>
          </p>
          <button
            v-if="confirmando?.tipo !== 'excluir-evento'"
            type="button"
            class="btn btn--perigo"
            @click="confirmando = { tipo: 'excluir-evento' }"
          >
            Excluir evento
          </button>
          <div v-else class="confirmacao__acoes">
            <button
              type="button"
              class="btn btn--secundario"
              :disabled="processando"
              @click="confirmando = null"
            >
              Voltar
            </button>
            <button
              type="button"
              class="btn btn--perigo"
              :disabled="processando"
              @click="confirmar"
            >
              {{ processando ? 'Excluindo…' : 'Confirmar exclusão' }}
            </button>
          </div>
        </div>
      </section>
    </template>
  </section>
</template>

<style scoped>
.detalhe {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--sp-4);
}

.voltar {
  width: fit-content;
  font-size: var(--fs-sm);
  color: var(--cor-muted);
  text-decoration: none;
}

.voltar:hover {
  text-decoration: underline;
}

.quadro {
  min-width: 0;
  padding: var(--sp-5);
  border: 1px solid var(--cor-borda);
  border-radius: var(--raio-lg);
  background-color: var(--cor-superficie);
  box-shadow: var(--sombra-1);
}

.btn {
  text-decoration: none;
}

h1 {
  font-size: var(--fs-xl);
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;
}

h2 {
  font-size: var(--fs-lg);
}

.capa {
  display: grid;
  grid-template-columns: minmax(0, 340px) minmax(0, 1fr);
  align-items: center;
  gap: var(--sp-6);
}

.capa__imagem {
  border-radius: var(--raio-md);
}

.capa__dados {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--sp-2);
}

.capa__acoes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-3);
  margin-top: var(--sp-3);
}

.indicadores {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--sp-4);
}

.indicadores dt {
  font-size: var(--fs-sm);
  color: var(--cor-muted);
}

.indicador__valor {
  margin-block: var(--sp-1);
  font-size: var(--fs-xl);
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.02em;
}

.indicador__detalhe {
  font-size: var(--fs-xs);
  color: var(--cor-muted);
}

.ocupacao__barra {
  height: 8px;
  margin-top: var(--sp-2);
  overflow: hidden;
  border-radius: 999px;
  background-color: var(--cor-destaque-fundo);
}

.ocupacao__barra span {
  display: block;
  height: 100%;
  background-color: #2f6f9f;
}

.cabecalho-secao {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  margin-bottom: var(--sp-4);
}

.vazio {
  font-size: var(--fs-sm);
}

.tabela {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--fs-sm);
}

.tabela th,
.tabela td {
  text-align: left;
  padding: var(--sp-3);
  border-bottom: 1px solid var(--cor-borda);
}

.tabela tbody tr:last-child td {
  border-bottom: 0;
}

.tabela th {
  font-weight: 600;
  color: var(--cor-muted);
}

.tabela .numero {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.lote__nome {
  font-weight: 600;
}

.linha--finalizada {
  color: var(--cor-muted);
}

.tabela .acoes-linha {
  text-align: right;
  white-space: nowrap;
}

.acoes-linha > * + * {
  margin-left: var(--sp-3);
}

.acoes-linha a {
  display: inline-block;
  color: var(--cor-tinta);
}

.link-acao {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: var(--cor-tinta);
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}

.link-acao--perigo {
  color: var(--cor-erro);
  text-decoration: none;
}

.confirmacao {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}

.confirmacao__acoes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2);
}

.encerramento__opcao {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  padding-top: var(--sp-4);
  font-size: var(--fs-sm);
}

.encerramento__opcao + .encerramento__opcao {
  margin-top: var(--sp-4);
  border-top: 1px solid var(--cor-borda);
}

.encerramento__opcao p {
  display: flex;
  flex: 1 1 280px;
  flex-direction: column;
}

@media (max-width: 760px) {
  .quadro {
    padding: var(--sp-4);
  }

  .capa {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--sp-4);
  }
}
</style>
