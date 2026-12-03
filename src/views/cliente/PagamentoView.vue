<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useNotificacoes } from '@/stores/notificacoes'
import { useCompraStore } from '@/stores/compra'
import { consultarPedido } from '@/services/clientes'
import { formatarDinheiro } from '@/utils/formato'

const router = useRouter()
const toast = useNotificacoes()
const compraStore = useCompraStore()

const RESERVA_MS = 15 * 60 * 1000
/** O pagamento acontece em outra aba: esta consulta o pedido até ele ser confirmado. */
const INTERVALO_CONSULTA_MS = 5_000

const contexto = compraStore.atual
const agora = ref(Date.now())
let cronometro: ReturnType<typeof setInterval> | undefined
let consulta: ReturnType<typeof setInterval> | undefined
const paginaAberta = ref(false)

const restanteMs = computed(() =>
  contexto ? Math.max(0, contexto.criadaEm + RESERVA_MS - agora.value) : 0,
)
const expirado = computed(() => restanteMs.value === 0)
const contadorFormatado = computed(() => {
  const totalSegundos = Math.floor(restanteMs.value / 1000)
  const mm = String(Math.floor(totalSegundos / 60)).padStart(2, '0')
  const ss = String(totalSegundos % 60).padStart(2, '0')
  return `${mm}:${ss}`
})

async function copiarPix() {
  if (!contexto?.compra.qrCodePix) return
  try {
    await navigator.clipboard.writeText(contexto.compra.qrCodePix)
    toast.add({ severity: 'success', summary: 'Código copiado', life: 2000 })
  } catch {
    toast.add({
      severity: 'warn',
      summary: 'Não foi possível copiar',
      detail: 'Copie o código manualmente.',
      life: 3000,
    })
  }
}

async function verificarPagamento() {
  if (!contexto) return
  try {
    const pedido = await consultarPedido(contexto.compra.pedidoId)
    // Pode ter saído da tela enquanto a consulta respondia.
    if (consulta && pedido.status === 'PAGO') concluir()
  } catch {
    // Falha passageira: a próxima consulta tenta de novo.
  }
}

function concluir() {
  if (!contexto) return
  const pedidoId = String(contexto.compra.pedidoId)
  compraStore.limpar()
  router.push({ name: 'pedido-cliente', params: { pedidoId } })
}

onMounted(() => {
  // Recarregou a página: os dados de pagamento só existiam em memória.
  if (!contexto) {
    router.replace({ name: 'meus-pedidos' })
    return
  }
  cronometro = setInterval(() => {
    agora.value = Date.now()
  }, 1000)
  consulta = setInterval(verificarPagamento, INTERVALO_CONSULTA_MS)
})

onUnmounted(() => {
  if (cronometro) clearInterval(cronometro)
  clearInterval(consulta)
  consulta = undefined
})
</script>

<template>
  <section v-if="contexto" class="jornada pagamento pilha">
    <header class="pilha">
      <h1>Pagamento</h1>
      <div class="resumo">
        <strong>{{ contexto.nomeEvento }}</strong>
        <span>
          {{ contexto.nomeLote }} · {{ contexto.quantidade }}
          {{ contexto.quantidade === 1 ? 'ingresso' : 'ingressos' }}
        </span>
        <div class="pagamento__total">
          <span>Total da compra</span
          ><strong>{{ formatarDinheiro(contexto.compra.valorTotal) }}</strong>
        </div>
      </div>
    </header>

    <p v-if="expirado" class="alerta alerta--erro">
      A reserva expirou. Os ingressos foram liberados —
      <RouterLink :to="{ name: 'home' }">volte aos eventos</RouterLink> para tentar de novo.
    </p>
    <p v-else class="alerta alerta--aviso">
      Reserva garantida por mais <strong>{{ contadorFormatado }}</strong
      >. Conclua o pagamento antes disso.
    </p>

    <template v-if="!expirado">
      <div v-if="contexto.compra.qrCodePix" class="pagamento__instrucoes pilha">
        <h2>PIX copia e cola</h2>
        <p class="texto-muted">
          Abra o app do seu banco, escolha pagar com PIX e cole o código abaixo.
        </p>
        <code class="pix">{{ contexto.compra.qrCodePix }}</code>
        <div>
          <button type="button" class="btn btn--primario" @click="copiarPix">
            Copiar código PIX
          </button>
        </div>
      </div>

      <div v-else class="pagamento__instrucoes pilha">
        <h2>
          {{ contexto.metodoPagamento === 'PIX' ? 'Pagamento com PIX' : 'Pagamento com cartão' }}
        </h2>
        <p class="texto-muted">
          A página segura de pagamento abre em outra aba. Deixe esta aberta: ela avança sozinha
          quando o pagamento for confirmado.
        </p>
        <div>
          <a
            v-if="contexto.compra.urlPagamento"
            :href="contexto.compra.urlPagamento"
            target="_blank"
            rel="noopener"
            class="btn btn--primario"
            @click="paginaAberta = true"
          >
            Ir para o pagamento
          </a>
        </div>
        <p v-if="paginaAberta" class="texto-muted" role="status">
          Aguardando a confirmação do pagamento…
        </p>
      </div>

      <p class="texto-muted nota">Ambiente de testes: nenhuma cobrança real é feita.</p>

      <div>
        <button type="button" class="btn btn--secundario" @click="concluir">
          Acompanhar pedido
        </button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.resumo {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
}

.pagamento {
  max-width: 720px;
}
.pagamento__total {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--sp-3);
  margin-top: var(--sp-4);
  padding-top: var(--sp-4);
  border-top: 1px solid var(--cor-borda);
}
.pagamento__total strong {
  color: var(--cor-destaque);
  font-size: var(--fs-xl);
  font-variant-numeric: tabular-nums;
}
.pagamento__instrucoes {
  padding: var(--sp-5);
  border: 1px solid var(--cor-borda);
  border-radius: var(--raio-lg);
  background: var(--cor-superficie);
}
@media (max-width: 520px) {
  .pagamento__instrucoes {
    padding: var(--sp-4);
  }
  .pagamento .btn {
    width: 100%;
  }
}

.pix {
  display: block;
  padding: var(--sp-4);
  background-color: var(--cor-fundo-alt);
  border: 1px solid var(--cor-borda-forte);
  border-radius: var(--raio-sm);
  font-size: var(--fs-sm);
  word-break: break-all;
}

.nota {
  font-size: var(--fs-xs);
}

a.btn {
  text-decoration: none;
}
</style>
