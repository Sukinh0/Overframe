# Overframe

Crie frames e layouts de cartas, padronize os textos e gere um PDF A4 pronto para imprimir.

## Rodar

```bash
npm install
npm run dev      # desenvolvimento
npm test         # testes
npm run build    # gera a pasta dist/ (site estático)
```

## O que faz

- Editor com arrastar e soltar: texto, imagem, caixa e ícones
- 13 frames próprios (clássicos, celestiais e metálicos), 5 modelos prontos e selos em vários formatos
- Envio dos seus frames e ícones; PNG com miolo transparente pode ir por cima da arte
- Tamanhos japonês (59 × 86 mm) e standard (63 × 88 mm)
- Texto com `{fogo}` (ícone), `**negrito**`, tópicos com `- `, recuo, justificado e ajuste automático à caixa
- Importação de CSV/XLSX e lista com pré-visualização
- PDF A4 com 9 cartas por folha, marcas de corte, sangria e frente e verso (virar na borda longa)

## Planilha

A primeira linha é o cabeçalho: `modelo`, `quantidade` e uma coluna por campo do modelo (`nome`, `texto`, ...).
Na coluna `arte`, escreva o nome do arquivo de imagem enviado em **Cartas → Enviar artes**.
Use `\n` para quebrar linha.

## Onde ficam os dados

Só no navegador (IndexedDB). Use **Exportar projeto** para guardar um backup ou mandar para um amigo.

## Próximo passo

Importar decks `.ydk` para proxies de Yu-Gi-Oh! (uso casual), com um servidor pequeno para baixar e guardar as imagens do YGOPRODeck.
