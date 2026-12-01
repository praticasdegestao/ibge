# Questionário IBGE – Embrapa Mandioca e Fruticultura (versão 3: vários respondentes)

Cada colega preenche e salva a sua própria resposta. Nenhum campo é obrigatório.
A resposta institucional que existia na versão anterior agora é a resposta de **Gilmar Souza Santos**.

## Arquivos
- `index.html`, `styles.css`, `app.js`: a página.
- `questionario.js`: as perguntas (com 8 espaços para produtos; os produtos 6 a 8 vão para B3b no formulário oficial).
- `exemplo.js`: resposta-base da Unidade, usada pelo script SQL numa instalação nova. A página não usa este arquivo.
- `criar_banco_ibge.sql`: script do banco (versão 3).

## Atualização (é necessário rodar o SQL)
1. No Supabase (projeto `ibge`), abra SQL Editor > New query, cole `criar_banco_ibge.sql` e clique em Run.
   - A resposta da versão 2 é atribuída a Gilmar Souza Santos. Nada é apagado e o histórico continua.
   - Respostas de teste da versão 1, se houver, ficam arquivadas (ocultas na página, mas preservadas no banco).
   - A página volta a poder criar questionários; continua sem poder apagar.
2. Substitua `index.html`, `app.js`, `styles.css` e `questionario.js`. Recarregue a página com Ctrl+F5.
   - Se aparecer o aviso “banco ainda está na versão anterior”, o passo 1 ainda não foi feito.

## Uso
- **Formulário:** abre em branco. Informe o nome, preencha o que souber e clique em “💾 Salvar minha resposta”. Depois de salvar, novos cliques em Salvar atualizam a mesma resposta. “＋ Novo questionário” limpa o formulário para outra pessoa.
- **Aba 📋 Respostas:**
  - **Quem respondeu:** tabela com cada respondente e o percentual respondido por seção. Passe o mouse para ver os códigos das perguntas. Clique no nome para ver a resposta completa, com opções de editar e exportar CSV.
  - **Perguntas respondidas:** para cada pergunta, quantas pessoas responderam e quem.
  - **Comparativo:** respostas lado a lado, com consensos e divergências.
  - **Histórico:** quem salvou o quê e quando, com filtros por pessoa, pergunta e período.
