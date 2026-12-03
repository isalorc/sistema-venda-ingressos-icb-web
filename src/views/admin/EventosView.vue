<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { listarEventos } from '@/services/admin'
import { tratarErro } from '@/services/api'
import type { EventoAdmin } from '@/types/api'
import { filtrarEventos, situacaoDasVendas, type FiltroEventos } from '@/utils/evento'
import { formatarPeriodo } from '@/utils/formato'

const FILTROS: { valor: FiltroEventos; rotulo: string }[] = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'abertos', rotulo: 'Abertos' },
  { valor: 'encerrados', rotulo: 'Encerrados' },
]

const route = useRoute()
const router = useRouter()

const eventos = ref<EventoAdmin[]>([])
const carregando = ref(true)
const erro = ref('')

/** Fica na URL para sobreviver ao F5 e ao "voltar" do navegador. */
const filtro = computed<FiltroEventos>(
  () => FILTROS.find((f) => f.valor === route.query.situacao)?.valor ?? 'todos',
)
const visiveis = computed(() => filtrarEventos(eventos.value, filtro.value))

function filtrar(valor: FiltroEventos) {
  router.replace({ query: valor === 'todos' ? {} : { situacao: valor } })
}

async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    eventos.value = await listarEventos()
  } catch (e) {
    erro.value = tratarErro(e).mensagem
  } finally {
    carregando.value = false
  }
}

onMounted(carregar)
</script>

<template>
  <section class="pilha">
    <div class="cabecalho-secao">
      <h1>Eventos</h1>
      <RouterLink :to="{ name: 'admin-evento-novo' }" class="btn btn--primario">
        Novo evento
      </RouterLink>
    </div>

    <p v-if="carregando" class="texto-muted">Carregando…</p>
    <p v-else-if="erro" class="alerta alerta--erro">{{ erro }}</p>
    <p v-else-if="eventos.length === 0" class="texto-muted">Nenhum evento cadastrado.</p>

    <template v-else>
      <div class="segmentado" role="group" aria-label="Filtrar eventos">
        <button
          v-for="opcao in FILTROS"
          :key="opcao.valor"
          type="button"
          :aria-pressed="filtro === opcao.valor"
          @click="filtrar(opcao.valor)"
        >
          {{ opcao.rotulo }} ({{ filtrarEventos(eventos, opcao.valor).length }})
        </button>
      </div>

      <div class="quadro">
        <p v-if="visiveis.length === 0" class="texto-muted vazio">
          Nenhum evento {{ filtro === 'abertos' ? 'aberto' : 'encerrado' }}.
        </p>
        <div v-else class="tabela-rolagem">
          <table class="tabela">
            <thead>
              <tr>
                <th>Evento</th>
                <th>Data</th>
                <th>Vendas</th>
                <th class="numero">Lotes</th>
                <th class="numero">Restantes</th>
                <th><span class="visualmente-oculto">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="evento in visiveis" :key="evento.id">
                <td class="evento__nome">
                  {{ evento.nome }}
                  <span v-if="evento.jaOcorreu && !evento.cancelado" class="etiqueta">
                    já ocorreu
                  </span>
                </td>
                <td>{{ formatarPeriodo(evento.dataHora, evento.dataFim) }}</td>
                <td>
                  <span class="selo" :class="`selo--${situacaoDasVendas(evento).tom}`">
                    {{ situacaoDasVendas(evento).texto }}
                  </span>
                </td>
                <td class="numero">{{ evento.quantidadeLotes }}</td>
                <td class="numero">
                  {{
                    evento.ingressosTotais
                      ? `${evento.ingressosDisponiveis} de ${evento.ingressosTotais}`
                      : '—'
                  }}
                </td>
                <td class="acoes-linha">
                  <RouterLink
                    :to="{ name: 'admin-evento-detalhe', params: { eventoId: String(evento.id) } }"
                    :aria-label="`Abrir ${evento.nome}`"
                  >
                    Abrir
                  </RouterLink>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.cabecalho-secao {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.cabecalho-secao h1 {
  font-size: var(--fs-xl);
}

.cabecalho-secao .btn {
  text-decoration: none;
}

.quadro {
  padding: var(--sp-3) var(--sp-4);
  border: 1px solid var(--cor-borda);
  border-radius: var(--raio-lg);
  background-color: var(--cor-superficie);
  box-shadow: var(--sombra-1);
}

.vazio {
  padding: var(--sp-5) 0;
  text-align: center;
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

.evento__nome {
  font-weight: 600;
}

.tabela .acoes-linha {
  text-align: right;
  white-space: nowrap;
}

.acoes-linha a {
  color: var(--cor-tinta);
}

.etiqueta {
  display: inline-block;
  margin-left: var(--sp-2);
  padding: 0 var(--sp-2);
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--cor-muted);
  background-color: var(--cor-fundo-alt);
  border-radius: var(--raio-sm);
}
</style>
