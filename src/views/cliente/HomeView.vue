<script setup lang="ts">
import { onMounted, ref } from 'vue'
import BannerEvento from '@/components/BannerEvento.vue'
import DataEvento from '@/components/DataEvento.vue'
import CarrosselEventos from '@/components/CarrosselEventos.vue'
import FaixaInstitucional from '@/components/FaixaInstitucional.vue'
import { formatarDisponibilidade } from '@/utils/disponibilidade'
import { listarEventosDisponiveis } from '@/services/eventos'
import { tratarErro } from '@/services/api'
import type { EventoResumo } from '@/types/api'
import { formatarData, formatarDinheiro } from '@/utils/formato'

const eventos = ref<EventoResumo[]>([])
const carregando = ref(true)
const erro = ref('')

async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    eventos.value = await listarEventosDisponiveis()
  } catch (e) {
    erro.value = tratarErro(e).mensagem
  } finally {
    carregando.value = false
  }
}

onMounted(carregar)
</script>

<template>
  <section class="vitrine pagina-ampla">
    <header class="vitrine__cabecalho">
      <p class="vitrine__origem">ICB Santos · Eventos</p>
      <h1>Eventos</h1>
    </header>

    <p v-if="carregando" class="vitrine__estado texto-muted" role="status">Carregando…</p>
    <p v-else-if="erro" class="alerta alerta--erro" role="alert">{{ erro }}</p>
    <template v-else>
      <CarrosselEventos :eventos="eventos" />
      <section v-if="eventos.length" class="vitrine__proximos" aria-labelledby="proximos-eventos">
        <h2 id="proximos-eventos">Próximos eventos</h2>
        <ul class="grade">
          <li v-for="evento in eventos" :key="evento.id" class="cartao">
            <BannerEvento :src="evento.imagemUrl" :evento-id="evento.id" />
            <div class="cartao__corpo pilha">
              <h2>{{ evento.nome }}</h2>
              <DataEvento :inicio="evento.dataHora" :fim="evento.dataFim" />
              <p v-if="evento.descricao" class="cartao__descricao">{{ evento.descricao }}</p>
            </div>
            <div class="cartao__rodape">
              <div v-if="evento.statusVendas === 'AGENDADA'">
                <span class="cartao__preco"
                  >a partir de {{ formatarDinheiro(evento.menorPreco) }}</span
                >
                <span class="texto-muted">
                  Vendas
                  {{
                    evento.aberturaVendas
                      ? `a partir de ${formatarData(evento.aberturaVendas)}`
                      : 'em breve'
                  }}
                </span>
              </div>
              <div v-else>
                <span class="cartao__preco"
                  >a partir de {{ formatarDinheiro(evento.menorPreco) }}</span
                >
                <span class="texto-muted">{{
                  formatarDisponibilidade(evento.ingressosDisponiveis)
                }}</span>
              </div>
              <RouterLink
                :to="{ name: 'evento-detalhe', params: { eventoId: String(evento.id) } }"
                class="btn btn--primario"
                :aria-label="`Ver evento: ${evento.nome}`"
              >
                Ver evento
              </RouterLink>
            </div>
          </li>
        </ul>
      </section>
      <FaixaInstitucional />
    </template>
  </section>
</template>

<style scoped>
.vitrine {
  display: grid;
  gap: var(--sp-6);
}
.vitrine__cabecalho {
  max-width: 720px;
  padding-block: var(--sp-4) var(--sp-2);
}
.vitrine__proximos > h2 {
  margin-bottom: var(--sp-5);
  font-size: var(--fs-xl);
  letter-spacing: -0.025em;
}
.vitrine__origem {
  margin-bottom: var(--sp-3);
  font-size: var(--fs-xs);
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--cor-destaque);
}
h1 {
  font-size: clamp(2rem, 5vw, 3rem);
  letter-spacing: -0.04em;
  margin-bottom: var(--sp-3);
  text-wrap: balance;
}
.vitrine__estado {
  padding: var(--sp-7) var(--sp-4);
  border: 1px dashed var(--cor-borda-forte);
  border-radius: var(--raio-lg);
  text-align: center;
}
.grade {
  list-style: none;
  padding: 0;
  display: grid;
  gap: var(--sp-5);
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 290px), 1fr));
  align-items: stretch;
}
.cartao {
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: var(--cor-superficie);
  border: 1px solid var(--cor-borda);
  border-radius: var(--raio-lg);
  overflow: hidden;
  box-shadow: var(--sombra-1);
  transition:
    box-shadow 0.2s ease,
    border-color 0.2s ease;
}
.cartao:hover,
.cartao:focus-within {
  border-color: var(--cor-destaque-borda);
  box-shadow: var(--sombra-2);
}
.cartao__corpo {
  padding: var(--sp-5);
  flex: 1;
  overflow-wrap: anywhere;
}
.cartao__corpo h2 {
  font-size: var(--fs-lg);
  letter-spacing: -0.02em;
}
.cartao__descricao {
  font-size: var(--fs-sm);
  color: var(--cor-muted);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.cartao__rodape {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-4);
  margin-inline: var(--sp-5);
  padding-block: var(--sp-4) var(--sp-5);
  border-top: 1px solid var(--cor-borda);
}
.cartao__rodape > div {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  font-size: var(--fs-xs);
}
.cartao__preco {
  font-size: var(--fs-sm);
  font-weight: 600;
}
.cartao__rodape .btn {
  flex-shrink: 0;
  min-height: 44px;
  text-decoration: none;
}
@media (prefers-reduced-motion: reduce) {
  .cartao {
    transition: none;
  }
}
</style>
