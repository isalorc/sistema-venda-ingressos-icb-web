<script setup lang="ts">
import { computed } from 'vue'
import { useNotificacoes } from '@/stores/notificacoes'

const notificacoes = useNotificacoes()
const comuns = computed(() => notificacoes.mensagens.filter(({ severity }) => severity !== 'error'))
const erros = computed(() => notificacoes.mensagens.filter(({ severity }) => severity === 'error'))
const icones = { success: '✓', info: 'ⓘ', warn: '⚠', error: '⊗' }

function retomarSeInativo(id: number, evento: Event) {
  const cartao = evento.currentTarget as HTMLElement
  queueMicrotask(() => {
    if (!cartao.matches(':hover, :focus-within')) notificacoes.retomar(id)
  })
}
</script>

<template>
  <div class="visualmente-oculto" role="status" aria-atomic="false" aria-relevant="additions">
    <p v-for="mensagem in comuns" :key="mensagem.id">{{ mensagem.summary }}. {{ mensagem.detail }}</p>
  </div>
  <div class="visualmente-oculto" role="alert" aria-atomic="false" aria-relevant="additions">
    <p v-for="mensagem in erros" :key="mensagem.id">{{ mensagem.summary }}. {{ mensagem.detail }}</p>
  </div>
  <div class="notificacoes">
    <div
      v-for="mensagem in notificacoes.mensagens"
      :key="mensagem.id"
      class="notificacao"
      :class="`notificacao--${mensagem.severity}`"
      @mouseenter="notificacoes.pausar(mensagem.id)"
      @mouseleave="retomarSeInativo(mensagem.id, $event)"
      @focusin="notificacoes.pausar(mensagem.id)"
      @focusout="retomarSeInativo(mensagem.id, $event)"
    >
      <span class="notificacao__icone" aria-hidden="true">{{ icones[mensagem.severity] }}</span>
      <div>
        <strong>{{ mensagem.summary }}</strong>
        <p v-if="mensagem.detail">{{ mensagem.detail }}</p>
      </div>
      <button
        type="button"
        :aria-label="`Fechar notificação: ${mensagem.summary}`"
        @click="notificacoes.fechar(mensagem.id)"
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.notificacoes {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 1100;
  display: grid;
  gap: var(--sp-3);
  width: min(25rem, calc(100% - 40px));
  pointer-events: none;
}
.notificacao {
  --cor-notificacao: var(--cor-destaque);
  --fundo-notificacao: var(--cor-destaque-fundo);
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: start;
  gap: var(--sp-3);
  padding: var(--sp-3);
  border: 1px solid currentColor;
  border-radius: var(--raio-md);
  background: var(--fundo-notificacao);
  color: var(--cor-notificacao);
  box-shadow: var(--sombra-2);
  overflow-wrap: anywhere;
  pointer-events: auto;
}
.notificacao--success {
  --cor-notificacao: var(--cor-sucesso);
  --fundo-notificacao: var(--cor-sucesso-fundo);
}
.notificacao--warn {
  --cor-notificacao: var(--cor-aviso);
  --fundo-notificacao: var(--cor-aviso-fundo);
}
.notificacao--error {
  --cor-notificacao: var(--cor-erro);
  --fundo-notificacao: var(--cor-erro-fundo);
}
.notificacao__icone {
  font-size: var(--fs-lg);
  line-height: 1.2;
}
.notificacao p {
  margin-top: var(--sp-1);
  font-size: var(--fs-sm);
}
.notificacao button {
  display: grid;
  place-items: center;
  min-width: 32px;
  min-height: 32px;
  border: 0;
  border-radius: var(--raio-sm);
  background: transparent;
  color: inherit;
  font-size: var(--fs-lg);
  cursor: pointer;
}
.notificacao button:hover {
  background: #0000000d;
}
.notificacao button:focus-visible {
  outline: 2px solid currentColor;
}
</style>
