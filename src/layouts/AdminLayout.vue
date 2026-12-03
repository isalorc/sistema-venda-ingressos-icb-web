<script setup lang="ts">
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useClienteStore } from '@/stores/cliente'
import logoIcb from '@/assets/logo-icb.png'

const router = useRouter()
const auth = useAuthStore()
const cliente = useClienteStore()

function sair() {
  auth.sair()
  // Com cliente logado, a tela de login redirecionaria para "Meus pedidos".
  cliente.sair()
  router.push({ name: 'entrar' })
}
</script>

<template>
  <div class="admin">
    <header class="admin__cabecalho">
      <div class="admin__marca">
        <img :src="logoIcb" alt="ICB Santos" width="32" height="32" />
        <span>Painel administrativo</span>
      </div>

      <nav class="admin__nav">
        <RouterLink :to="{ name: 'admin-painel' }">Painel</RouterLink>
        <RouterLink :to="{ name: 'admin-eventos' }">Eventos</RouterLink>
      </nav>

      <button type="button" class="btn btn--secundario" @click="sair">Sair</button>
    </header>

    <main class="admin__conteudo container">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.admin {
  /* Cabeçalho e conteúdo compartilham a mesma largura. */
  --largura-admin: 1320px;
}

.admin__cabecalho {
  display: flex;
  align-items: center;
  gap: var(--sp-5);
  min-height: var(--altura-cabecalho);
  padding-inline: max(var(--sp-4), calc((100% - var(--largura-admin)) / 2));
  background-color: var(--cor-superficie);
  border-bottom: 1px solid var(--cor-borda);
}

.admin__marca {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  font-weight: 600;
  line-height: 1.25;
}

.admin__marca img {
  flex-shrink: 0;
  border-radius: var(--raio-sm);
}

.admin__nav {
  display: flex;
  gap: var(--sp-4);
  margin-right: auto;
}

.admin__nav a {
  text-decoration: none;
  font-size: var(--fs-sm);
  font-weight: 500;
  color: var(--cor-muted);
  padding: var(--sp-1) 0;
  border-bottom: 2px solid transparent;
}

.admin__nav a.router-link-active {
  color: var(--cor-tinta);
  border-bottom-color: var(--cor-tinta);
}

.admin__conteudo {
  max-width: calc(var(--largura-admin) + 2 * var(--sp-4));
  padding-block: var(--sp-6);
}

/* Campos em largura confortável de leitura, sem esticar em telas grandes. */
.admin__conteudo :deep(form) {
  max-width: 720px;
}

.admin__conteudo :deep(form .banner-evento) {
  width: 100%;
  max-width: 400px;
  border-radius: var(--raio-md);
}

/* Em telas estreitas a tabela rola dentro da própria área, não a página. */
.admin__conteudo :deep(.tabela-rolagem) {
  position: relative; /* contém o rótulo oculto da coluna de ações */
  overflow-x: auto;
}

@media (max-width: 760px) {
  .admin__cabecalho {
    gap: var(--sp-3);
  }

  .admin__conteudo :deep(.tabela th),
  .admin__conteudo :deep(.tabela td:not([colspan])) {
    white-space: nowrap;
  }
}

/* No celular o logo basta: o espaço fica para o menu. */
@media (max-width: 480px) {
  .admin__marca span {
    display: none;
  }
}
</style>
