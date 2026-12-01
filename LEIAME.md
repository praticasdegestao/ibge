# Questionário IBGE – resposta da Embrapa Mandioca e Fruticultura

A página mantém uma única resposta: a resposta institucional da Embrapa Mandioca e Fruticultura. Cada pessoa da equipe pode editá-la. Os ajustes só passam a valer depois de revisados e confirmados, e cada confirmação fica registrada no histórico com o nome de quem ajustou.

## Arquivos
- `index.html`, `styles.css`, `app.js`: a página.
- `questionario.js`: as perguntas, incluindo 8 espaços para produtos de dados. O formulário oficial aceita 5; os produtos 6 a 8 devem ser transcritos em B3b.
- `exemplo.js`: resposta-base usada na carga inicial do banco e como referência quando o banco não está acessível.
- `criar_banco_ibge.sql`: script do banco.

## Instalação
1. No Supabase (projeto `ibge`), abra SQL Editor > New query, cole `criar_banco_ibge.sql` e clique em Run.
   - O script cria a resposta oficial (chave `embrapa-mandioca-fruticultura`) e a tabela `historico_ajustes`.
   - Se a versão anterior do script já tiver sido executada, a linha de exemplo é reaproveitada e a versão antiga fica guardada no histórico.
   - Executar o script de novo não apaga ajustes já confirmados.
2. Abra ou publique `index.html` (GitHub Pages, Netlify, servidor interno etc.).

## Como funciona
- **Editar:** as perguntas alteradas ficam com borda laranja e mostram a versão confirmada, com o botão “desfazer”. As abas com alterações exibem um ponto laranja. O que ainda não foi confirmado fica guardado neste navegador.
- **Revisar e confirmar:** mostra o quadro “antes → depois”, pede o seu nome (obrigatório) e um comentário (opcional) e grava a nova versão no banco e no histórico.
  - Se outra pessoa tiver confirmado mudanças nas mesmas perguntas depois que você abriu a página, aparece um aviso antes de gravar.
- **Resultados:** traz a resposta atual (indicando quem ajustou cada pergunta), o histórico de ajustes com os detalhes de cada um e um resumo por pessoa. É possível exportar CSV da resposta e do histórico.

## Segurança
- A página não consegue criar outras respostas nem apagar nada. Só lê e edita a resposta oficial e acrescenta registros ao histórico.
- Qualquer pessoa com o link pode editar. Por isso o histórico guarda cada versão completa: uma versão anterior pode ser restaurada pelo SQL Editor (veja o comando no final do script).
