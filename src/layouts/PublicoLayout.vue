<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import logoIcb from '@/assets/logo-icb.png'
import { useClienteStore } from '@/stores/cliente'

const cliente = useClienteStore()
const router = useRouter()

function sair() {
  cliente.sair()
  router.push({ name: 'home' })
}

onMounted(() => {
  cliente.carregarPerfil()
})
</script>

<template>
  <div class="publico">
    <header class="publico__cabecalho">
      <RouterLink :to="{ name: 'home' }" class="publico__marca">
        <img :src="logoIcb" alt="" width="40" height="40" />
        <span>ICB Santos</span>
      </RouterLink>

      <nav class="publico__conta" aria-label="Sua conta">
        <template v-if="cliente.estaLogado">
          <span v-if="cliente.primeiroNome" class="publico__ola texto-muted">
            Olá, {{ cliente.primeiroNome }}
          </span>
          <RouterLink :to="{ name: 'meus-pedidos' }" class="publico__link">Meus pedidos</RouterLink>
          <button type="button" class="publico__link publico__sair" @click="sair">Sair</button>
        </template>
        <RouterLink v-else :to="{ name: 'entrar' }" class="btn btn--secundario publico__entrar">
          Entrar
        </RouterLink>
      </nav>
    </header>

    <main class="publico__conteudo">
      <RouterView />
    </main>

    <footer class="publico__rodape container">
      <div>
        <p class="publico__assinatura">Igreja Casa da Bênção — ICB Santos</p>
        <p class="texto-muted">Av. Conselheiro Nébias, 324 — Vila Matias, Santos/SP</p>
      </div>
      <RouterLink :to="{ name: 'admin-login' }" class="publico__admin"
        >Acesso administrativo</RouterLink
      >
    </footer>
  </div>
</template>

<style scoped>
.publico {
  /* Cabeçalho, rodapé e .pagina-ampla compartilham a mesma largura. */
  --largura-pagina: 1320px;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.publico__cabecalho {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  min-height: var(--altura-cabecalho);
  flex-wrap: wrap;
  padding: var(--sp-3) max(var(--sp-4), calc((100% - var(--largura-pagina)) / 2));
  background-color: var(--cor-superficie);
  border-bottom: 1px solid var(--cor-borda);
  box-shadow: var(--sombra-1);
}

.publico__marca {
  display: flex;
  align-items: center;
  min-height: 44px;
  gap: var(--sp-2);
  font-weight: 700;
  text-decoration: none;
  color: var(--cor-destaque);
  letter-spacing: -0.025em;
  font-size: 1.125rem;
}

.publico__marca img {
  border-radius: var(--raio-sm);
  flex-shrink: 0;
  object-fit: contain;
}

.publico__conta {
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  font-size: var(--fs-sm);
  flex-wrap: wrap;
}

.publico__link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: var(--cor-tinta);
  font-weight: 500;
  text-decoration: none;
}

.publico__link:hover {
  color: var(--cor-destaque);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.publico__sair {
  padding: 0;
  background: none;
  border: 0;
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}

.publico__entrar {
  text-decoration: none;
}

@media (max-width: 360px) {
  .publico__conta {
    width: 100%;
    justify-content: flex-end;
  }
}

@media (max-width: 480px) {
  .publico__ola {
    display: none;
  }

  .publico__conta {
    gap: var(--sp-3);
  }

  .publico .publico__rodape {
    flex-direction: column;
    align-items: flex-start;
  }
}

.publico__conteudo {
  flex: 1;
  display: grid;
  grid-template-columns: minmax(var(--sp-4), 1fr) minmax(0, var(--largura-conteudo)) minmax(
      var(--sp-4),
      1fr
    );
  align-content: start;
  padding-block: var(--sp-6);
}
.publico__conteudo > :deep(*) {
  grid-column: 2;
  min-width: 0;
}
.publico__conteudo > :deep(.pagina-ampla),
.publico__conteudo > :deep(.evento-detalhe) {
  grid-column: 1 / -1;
}
.publico__conteudo:has(> .evento-detalhe) {
  padding-top: 0;
}

.publico__rodape {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--sp-4);
  width: calc(100% - 2 * var(--sp-4));
  max-width: var(--largura-pagina);
  padding-inline: 0;
  padding-block: var(--sp-5);
  border-top: 1px solid var(--cor-borda);
  font-size: var(--fs-sm);
}

.publico__admin {
  flex-shrink: 0;
  font-size: var(--fs-xs);
  color: var(--cor-muted);
  text-underline-offset: 2px;
}
.publico__assinatura {
  margin-bottom: var(--sp-1);
  color: var(--cor-destaque);
  font-weight: 600;
}
</style>
