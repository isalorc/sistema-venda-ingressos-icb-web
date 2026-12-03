<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import GraficoVendas from '@/components/GraficoVendas.vue'
import { consultarPainel, consultarSistema } from '@/services/admin'
import { tratarErro } from '@/services/api'
import type { OcupacaoEvento, Painel, Sistema, StatusPedido, StatusVendas } from '@/types/api'
import { formatarDataHora, formatarDinheiro } from '@/utils/formato'
import { formatarDuracao, taxaDeConversao, variacao } from '@/utils/painel'

const PERIODOS = [7, 30, 90]
const INTERVALO_ATUALIZACAO_MS = 60_000

const ROTULO_PEDIDO: Record<StatusPedido, { texto: string; tom: string }> = {
  PAGO: { texto: 'Pago', tom: 'sucesso' },
  PENDENTE: { texto: 'Aguardando', tom: 'aviso' },
  EXPIRADO: { texto: 'Expirado', tom: 'neutro' },
  CANCELADO: { texto: 'Cancelado', tom: 'neutro' },
}

const ROTULO_VENDAS: Record<StatusVendas, string> = {
  A_VENDA: 'À venda',
  AGENDADA: 'Agendada',
  ENCERRADA: 'Encerrada',
}

const dias = ref(30)
const painel = ref<Painel | null>(null)
const sistema = ref<Sistema | null>(null)
const sistemaForaDoAr = ref(false)
const carregando = ref(true)
const erro = ref('')
const atualizadoAs = ref('')

let consultaAtual = 0
let temporizador: ReturnType<typeof setInterval> | undefined

async function carregar() {
  const consulta = ++consultaAtual
  carregando.value = true
  const [vendas, saude] = await Promise.allSettled([
    consultarPainel(dias.value),
    consultarSistema(),
  ])
  // Trocou o período enquanto carregava: só a última consulta vale.
  if (consulta !== consultaAtual) return

  if (vendas.status === 'fulfilled') {
    painel.value = vendas.value
    erro.value = ''
    atualizadoAs.value = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    })
  } else {
    erro.value = tratarErro(vendas.reason).mensagem
  }
  sistemaForaDoAr.value = saude.status === 'rejected'
  sistema.value = saude.status === 'fulfilled' ? saude.value : null
  carregando.value = false
}

function escolherPeriodo(valor: number) {
  dias.value = valor
  carregar()
}

const indicadores = computed(() => {
  if (!painel.value) return []
  const { atual, anterior } = painel.value
  const conversao = taxaDeConversao(atual)
  return [
    {
      rotulo: 'Arrecadado',
      valor: formatarDinheiro(atual.arrecadado),
      variacao: variacao(atual.arrecadado, anterior.arrecadado),
      detalhe: 'sem vendas no período anterior',
    },
    {
      rotulo: 'Ingressos vendidos',
      valor: atual.ingressosVendidos.toLocaleString('pt-BR'),
      variacao: variacao(atual.ingressosVendidos, anterior.ingressosVendidos),
      detalhe: 'sem vendas no período anterior',
    },
    {
      rotulo: 'Pedidos que viraram venda',
      valor: conversao === null ? '—' : `${conversao}%`,
      variacao: null,
      detalhe: `${atual.pedidosPagos} pagos · ${atual.pedidosExpirados} expirados · ${atual.pedidosCancelados} cancelados`,
    },
    {
      rotulo: 'Aguardando pagamento',
      valor: atual.pedidosPendentes.toLocaleString('pt-BR'),
      variacao: null,
      detalhe: 'reservas ainda no prazo',
    },
  ]
})

const saude = computed(() => {
  if (sistemaForaDoAr.value) return { ok: false, texto: 'Não foi possível consultar o sistema' }
  if (!sistema.value) return null
  return sistema.value.status === 'UP'
    ? { ok: true, texto: 'Sistema funcionando' }
    : { ok: false, texto: 'Sistema com problema' }
})

const banco = computed(() => {
  if (!sistema.value?.bancoDeDados) return 'em memória'
  return sistema.value.bancoDeDados === 'UP' ? 'conectado' : 'com problema'
})

const percentual = (parte: number, total: number) => (total === 0 ? 0 : (parte / total) * 100)
const ocupacao = (e: OcupacaoEvento) => Math.round(percentual(e.vendidos, e.capacidade))

function atualizarSeVisivel() {
  if (!document.hidden) carregar()
}

onMounted(() => {
  carregar()
  temporizador = setInterval(atualizarSeVisivel, INTERVALO_ATUALIZACAO_MS)
})
onUnmounted(() => {
  clearInterval(temporizador)
  consultaAtual++
})
</script>

<template>
  <section class="painel">
    <div class="painel__topo">
      <h1>Painel</h1>
      <div class="painel__controles">
        <span v-if="atualizadoAs" class="texto-muted painel__hora">
          Atualizado às {{ atualizadoAs }}
        </span>
        <div class="periodos" role="group" aria-label="Período">
          <button
            v-for="opcao in PERIODOS"
            :key="opcao"
            type="button"
            :aria-pressed="dias === opcao"
            @click="escolherPeriodo(opcao)"
          >
            {{ opcao }} dias
          </button>
        </div>
      </div>
    </div>

    <p v-if="erro" class="alerta alerta--erro" role="alert">{{ erro }}</p>
    <p v-if="!painel && carregando" class="texto-muted">Carregando…</p>

    <div v-if="painel" class="painel__dados" :class="{ 'painel__dados--atualizando': carregando }">
      <dl class="indicadores">
        <div v-for="item in indicadores" :key="item.rotulo" class="quadro">
          <dt>{{ item.rotulo }}</dt>
          <dd class="indicador__valor">{{ item.valor }}</dd>
          <dd class="indicador__detalhe">
            <template v-if="item.variacao !== null">
              <strong :class="item.variacao < 0 ? 'queda' : 'alta'">
                {{ item.variacao < 0 ? '▼' : '▲' }} {{ Math.abs(item.variacao) }}%
              </strong>
              vs. {{ painel.dias }} dias anteriores
            </template>
            <template v-else>{{ item.detalhe }}</template>
          </dd>
        </div>
      </dl>

      <section class="quadro">
        <h2>Arrecadação por dia</h2>
        <GraficoVendas :dias="painel.vendasPorDia" />
      </section>

      <div class="painel__colunas">
        <section class="quadro">
          <h2>Ocupação dos eventos <span class="texto-muted">agora</span></h2>
          <p v-if="painel.eventos.length === 0" class="texto-muted vazio">Nenhum evento ativo.</p>
          <template v-else>
            <ul class="ocupacoes" role="list">
              <li v-for="evento in painel.eventos" :key="evento.id">
                <div class="ocupacao__linha">
                  <RouterLink
                    :to="{ name: 'admin-evento-detalhe', params: { eventoId: String(evento.id) } }"
                  >
                    {{ evento.nome }}
                  </RouterLink>
                  <span v-if="evento.capacidade">{{ ocupacao(evento) }}%</span>
                </div>
                <div class="ocupacao__barra" aria-hidden="true">
                  <span
                    v-if="evento.vendidos"
                    class="ocupacao__vendidos"
                    :style="{ width: `${percentual(evento.vendidos, evento.capacidade)}%` }"
                  ></span>
                  <span
                    v-if="evento.reservados"
                    class="ocupacao__reservados"
                    :style="{ width: `${percentual(evento.reservados, evento.capacidade)}%` }"
                  ></span>
                </div>
                <p class="texto-muted ocupacao__detalhe">
                  <template v-if="evento.capacidade">
                    {{ evento.vendidos }} de {{ evento.capacidade }} vendidos
                    <template v-if="evento.reservados">
                      · {{ evento.reservados }} em reserva
                    </template>
                  </template>
                  <template v-else>Sem lotes cadastrados</template>
                  · {{ ROTULO_VENDAS[evento.statusVendas] }}
                </p>
              </li>
            </ul>
            <p class="legenda texto-muted" aria-hidden="true">
              <span><i class="legenda__cor ocupacao__vendidos"></i> Vendidos</span>
              <span><i class="legenda__cor ocupacao__reservados"></i> Em reserva</span>
            </p>
          </template>
        </section>

        <section class="quadro">
          <h2>Últimos pedidos</h2>
          <p v-if="painel.pedidosRecentes.length === 0" class="texto-muted vazio">
            Nenhum pedido neste período.
          </p>
          <ul v-else class="pedidos" role="list">
            <li v-for="pedido in painel.pedidosRecentes" :key="pedido.id">
              <div class="pedido__dados">
                <strong>{{ pedido.nomeCliente ?? 'Cliente não identificado' }}</strong>
                <span class="texto-muted">
                  {{ pedido.nomeEvento ?? 'Evento não identificado' }} ·
                  {{ pedido.quantidadeIngressos }}
                  {{ pedido.quantidadeIngressos === 1 ? 'ingresso' : 'ingressos' }}
                </span>
                <span class="texto-muted">{{ formatarDataHora(pedido.dataPedido) }}</span>
              </div>
              <div class="pedido__situacao">
                <span>{{ formatarDinheiro(pedido.valorTotal) }}</span>
                <span class="selo" :class="`selo--${ROTULO_PEDIDO[pedido.status].tom}`">
                  {{ ROTULO_PEDIDO[pedido.status].texto }}
                </span>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </div>

    <section v-if="saude" class="quadro sistema" aria-label="Saúde do sistema">
      <p class="sistema__estado" :class="saude.ok ? 'alta' : 'queda'">
        <span aria-hidden="true">{{ saude.ok ? '✓' : '!' }}</span> {{ saude.texto }}
      </p>
      <dl v-if="sistema" class="sistema__dados">
        <div>
          <dt>Banco de dados</dt>
          <dd>{{ banco }}</dd>
        </div>
        <div>
          <dt>No ar há</dt>
          <dd>{{ formatarDuracao(sistema.noArHaSegundos) }}</dd>
        </div>
        <div>
          <dt>Requisições</dt>
          <dd>{{ sistema.requisicoes.toLocaleString('pt-BR') }}</dd>
        </div>
        <div>
          <dt>Tempo médio</dt>
          <dd>{{ sistema.tempoMedioMs.toLocaleString('pt-BR') }} ms</dd>
        </div>
        <div>
          <dt>Erros do servidor</dt>
          <dd>{{ sistema.errosServidor.toLocaleString('pt-BR') }}</dd>
        </div>
      </dl>
    </section>
  </section>
</template>

<style scoped>
.painel,
.painel__dados {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--sp-4);
}

.painel__dados {
  transition: opacity 0.15s ease;
}

.painel__dados--atualizando {
  opacity: 0.6;
}

.painel__topo,
.painel__controles {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
}

h1 {
  font-size: var(--fs-xl);
}

h2 {
  margin-bottom: var(--sp-5);
  font-size: var(--fs-md);
}

h2 .texto-muted {
  font-size: var(--fs-xs);
  font-weight: 400;
}

.painel__hora {
  font-size: var(--fs-xs);
}

.periodos {
  display: flex;
  padding: 2px;
  border: 1px solid var(--cor-borda-forte);
  border-radius: var(--raio-md);
  background-color: var(--cor-superficie);
}

.periodos button {
  padding: var(--sp-2) var(--sp-3);
  border: 0;
  border-radius: 6px;
  background: none;
  font: inherit;
  font-size: var(--fs-sm);
  font-weight: 500;
  line-height: 1.2;
  color: var(--cor-muted);
  cursor: pointer;
}

.periodos button[aria-pressed='true'] {
  background-color: var(--cor-tinta);
  color: #fff;
}

.quadro {
  min-width: 0;
  padding: var(--sp-5);
  border: 1px solid var(--cor-borda);
  border-radius: var(--raio-lg);
  background-color: var(--cor-superficie);
  box-shadow: var(--sombra-1);
}

.indicadores {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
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

.alta {
  color: var(--cor-sucesso);
}

.queda {
  color: var(--cor-erro);
}

.painel__colunas {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr));
  align-items: start;
  gap: var(--sp-4);
}

.vazio {
  font-size: var(--fs-sm);
}

.ocupacoes,
.pedidos {
  padding: 0;
  list-style: none;
}

.ocupacoes {
  display: grid;
  gap: var(--sp-5);
}

.ocupacao__linha {
  display: flex;
  justify-content: space-between;
  gap: var(--sp-3);
  font-size: var(--fs-sm);
  font-weight: 600;
}

.ocupacao__linha a {
  overflow-wrap: anywhere;
  text-decoration: none;
}

.ocupacao__linha a:hover {
  text-decoration: underline;
}

.ocupacao__barra {
  display: flex;
  gap: 2px;
  height: 8px;
  margin-block: var(--sp-2);
  overflow: hidden;
  border-radius: 999px;
  background-color: var(--cor-destaque-fundo);
}

.ocupacao__barra span {
  min-width: 3px;
}

.ocupacao__vendidos {
  background-color: #2f6f9f;
}

.ocupacao__reservados {
  background-color: #9dbfd8;
}

.ocupacao__detalhe,
.legenda {
  font-size: var(--fs-xs);
}

.legenda {
  display: flex;
  gap: var(--sp-4);
  margin-top: var(--sp-5);
}

.legenda__cor {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
}

.pedidos li {
  display: flex;
  justify-content: space-between;
  gap: var(--sp-3);
  padding-block: var(--sp-3);
  border-top: 1px solid var(--cor-borda);
  font-size: var(--fs-sm);
}

.pedidos li:first-child {
  padding-top: 0;
  border-top: 0;
}

.pedido__dados {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow-wrap: anywhere;
}

.pedido__dados .texto-muted {
  font-size: var(--fs-xs);
}

.pedido__situacao {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--sp-1);
  font-weight: 600;
  white-space: nowrap;
}

.sistema {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-4) var(--sp-6);
}

.sistema__estado {
  font-size: var(--fs-sm);
  font-weight: 600;
}

.sistema__dados {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-3) var(--sp-6);
  font-size: var(--fs-sm);
}

.sistema__dados dt {
  font-size: var(--fs-xs);
  color: var(--cor-muted);
}

@media (max-width: 520px) {
  .quadro {
    padding: var(--sp-4);
  }
}

@media (prefers-reduced-motion: reduce) {
  .painel__dados {
    transition: none;
  }
}
</style>
