# Imagens ilustrativas de eventos

WebP extraídos do pacote local `tcc_icb_pacote_visual.zip`, fornecido pelo usuário.
São imagens geradas por IA, não fotografias da ICB ou de eventos realizados.

- `maos-erguidas-azul.webp`: 1672 × 941, aproximadamente 34 KB.
- `pregacao-microfone-azul.webp`: 1672 × 941, aproximadamente 49 KB.

Usadas pelo componente `BannerEvento.vue` somente quando `imagemUrl` está ausente
ou falha ao carregar. A legenda “Imagem ilustrativa” identifica esse uso. A escolha
é estável pelo ID do evento. Nenhuma imagem é gravada no cadastro como substituição
da URL informada. Os arquivos são importados pelo Vite e servidos localmente.

## Banners adicionais da terceira rodada

Extraídos, sem alteração, de `imagens_web/` no mesmo ZIP:
`maos-erguidas-azul-vermelho.webp` (~52 KB),
`maos-abertas-dourado-turquesa.webp` (~44 KB) e
`maos-abertas-violeta.webp` (~40 KB). Complementam a imagem de microfone na
demonstração dos quatro eventos cadastrados na API local. Esses três arquivos são
referenciados por URLs HTTP do servidor de desenvolvimento; não foram adicionados
ao código como eventos, fixtures ou seeds permanentes.
