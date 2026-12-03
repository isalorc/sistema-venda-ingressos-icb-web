<script setup lang="ts">
import { computed, ref } from 'vue'
import type { VendasDoDia } from '@/types/api'
import { formatarData, formatarDinheiro } from '@/utils/formato'
import { topoDoEixo } from '@/utils/painel'

const props = defineProps<{ dias: VendasDoDia[] }>()

const ativo = ref<number | null>(null)

const topo = computed(() => topoDoEixo(Math.max(0, ...props.dias.map((d) => d.arrecadado))))
const marcas = computed(() => [topo.value, topo.value / 2, 0])
const semVendas = computed(() => props.dias.every((d) => d.arrecadado === 0 && d.ingressos === 0))
const diaAtivo = computed(() => (ativo.value === null ? null : (props.dias[ativo.value] ?? null)))

/** Centro da coluna ativa, limitado para a dica não sair do gráfico. */
const posicaoDica = computed(() => {
  if (ativo.value === null) return '50%'
  const centro = ((ativo.value + 0.5) / props.dias.length) * 100
  return `clamp(4.5rem, ${centro}%, calc(100% - 4.5rem))`
})

// `data` vem só com o dia ("2026-11-28"); a formatação compartilhada espera hora.
const dataDe = (dia: VendasDoDia) => formatarData(`${dia.data}T00:00`)
const rotuloIngressos = (n: number) => `${n} ${n === 1 ? 'ingresso' : 'ingressos'}`
const rotuloEixo = (valor: number) => `R$ ${valor.toLocaleString('pt-BR')}`
const rotulosX = computed(() => {
  const ultimo = props.dias.length - 1
  return [...new Set([0, Math.floor(ultimo / 2), ultimo])]
    .map((i) => props.dias[i])
    .filter((d): d is VendasDoDia => d !== undefined)
    .map((d) => dataDe(d).slice(0, 5))
})

function mover(passo: number) {
  const ultimo = props.dias.length - 1
  const atual = ativo.value ?? (passo > 0 ? -1 : ultimo + 1)
  ativo.value = Math.min(ultimo, Math.max(0, atual + passo))
}
</script>

<template>
  <div class="grafico">
    <p v-if="semVendas" class="grafico__vazio texto-muted">Nenhuma venda paga neste período.</p>

    <template v-else>
      <div class="grafico__corpo">
        <div class="grafico__eixo-y" aria-hidden="true">
          <span v-for="marca in marcas" :key="marca">{{ rotuloEixo(marca) }}</span>
        </div>

        <div
          class="grafico__area"
          role="group"
          tabindex="0"
          aria-label="Arrecadação por dia. Use as setas para percorrer os dias."
          @keydown.right.prevent="mover(1)"
          @keydown.left.prevent="mover(-1)"
          @pointerleave="ativo = null"
          @blur="ativo = null"
        >
          <div
            v-for="(dia, i) in dias"
            :key="dia.data"
            class="grafico__faixa"
            :class="{ 'grafico__faixa--ativa': ativo === i }"
            @pointerenter="ativo = i"
            @pointerdown="ativo = i"
          >
            <span
              v-if="dia.arrecadado > 0"
              class="grafico__coluna"
              :style="{ height: `${(dia.arrecadado / topo) * 100}%` }"
            ></span>
          </div>

          <div v-if="diaAtivo" class="grafico__dica" role="status" :style="{ left: posicaoDica }">
            <strong>{{ formatarDinheiro(diaAtivo.arrecadado) }}</strong>
            <span>{{ rotuloIngressos(diaAtivo.ingressos) }}</span>
            <span>{{ dataDe(diaAtivo) }}</span>
          </div>
        </div>
      </div>

      <div class="grafico__eixo-x" aria-hidden="true">
        <span v-for="rotulo in rotulosX" :key="rotulo">{{ rotulo }}</span>
      </div>

      <details class="grafico__tabela">
        <summary>Ver em tabela</summary>
        <table>
          <thead>
            <tr>
              <th>Dia</th>
              <th>Ingressos</th>
              <th>Arrecadado</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="dia in dias.filter((d) => d.ingressos > 0)" :key="dia.data">
              <td>{{ dataDe(dia) }}</td>
              <td>{{ dia.ingressos }}</td>
              <td>{{ formatarDinheiro(dia.arrecadado) }}</td>
            </tr>
          </tbody>
        </table>
      </details>
    </template>
  </div>
</template>

<style scoped>
.grafico {
  /* Azul da marca em tom mais claro: o --cor-destaque é escuro demais para marca de gráfico. */
  --cor-serie: #2f6f9f;
}

.grafico__vazio {
  padding: var(--sp-7) 0;
  text-align: center;
  font-size: var(--fs-sm);
}

.grafico__corpo {
  display: grid;
  grid-template-columns: 4.5rem minmax(0, 1fr);
  gap: var(--sp-2);
  height: 200px;
}

.grafico__eixo-y {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  margin-block: -0.6em;
  text-align: right;
  font-size: var(--fs-xs);
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  color: var(--cor-muted);
}

.grafico__area {
  position: relative;
  display: flex;
  border-bottom: 1px solid var(--cor-borda-forte);
  background:
    linear-gradient(var(--cor-borda), var(--cor-borda)) 0 0 / 100% 1px no-repeat,
    linear-gradient(var(--cor-borda), var(--cor-borda)) 0 50% / 100% 1px no-repeat;
}

.grafico__area:focus-visible {
  outline: 2px solid var(--cor-destaque);
  outline-offset: 4px;
}

.grafico__faixa {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-inline: 1px;
}

.grafico__faixa--ativa {
  background-color: rgb(24 59 86 / 7%);
}

.grafico__coluna {
  width: 100%;
  max-width: 24px;
  min-height: 2px;
  border-radius: 4px 4px 0 0;
  background-color: var(--cor-serie);
}

.grafico__dica {
  position: absolute;
  bottom: calc(100% + var(--sp-1));
  display: flex;
  flex-direction: column;
  padding: var(--sp-2) var(--sp-3);
  transform: translateX(-50%);
  border: 1px solid var(--cor-borda);
  border-radius: var(--raio-md);
  background-color: var(--cor-superficie);
  box-shadow: var(--sombra-2);
  font-size: var(--fs-xs);
  line-height: 1.5;
  white-space: nowrap;
  color: var(--cor-muted);
  pointer-events: none;
  z-index: 1;
}

.grafico__dica strong {
  font-size: var(--fs-sm);
  color: var(--cor-tinta);
}

.grafico__eixo-x {
  display: flex;
  justify-content: space-between;
  margin: var(--sp-2) 0 0 calc(4.5rem + var(--sp-2));
  font-size: var(--fs-xs);
  color: var(--cor-muted);
}

.grafico__tabela {
  margin-top: var(--sp-3);
  font-size: var(--fs-sm);
}

.grafico__tabela summary {
  width: fit-content;
  cursor: pointer;
  color: var(--cor-muted);
}

.grafico__tabela table {
  width: 100%;
  margin-top: var(--sp-2);
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;
}

.grafico__tabela th,
.grafico__tabela td {
  padding: var(--sp-2);
  text-align: left;
  border-bottom: 1px solid var(--cor-borda);
}
</style>
