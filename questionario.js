/* =====================================================================
   Estrutura do questionário – Mapeamento dos produtores de dados
   Aceleradora de Capacidades em Fontes Alternativas de Dados (IBGE/ENCE)
   Tipos: text | textarea | email | radio | checkbox | matrix
   cond: a pergunta só aparece se a resposta de "q" estiver em "in"
   ===================================================================== */

const SIM_NAO_NS = ["Sim", "Não", "Não sabe informar"];
const AREAS = [
  "Planejamento, estatística e pesquisa", "Fazenda e finanças", "Saúde",
  "Segurança pública e justiça", "Assistência e desenvolvimento social", "Trabalho e renda",
  "Agricultura e desenvolvimento rural", "Meio ambiente e recursos hídricos",
  "Cartografia, geociências e terras", "Infraestrutura, transporte e energia",
  "Desenvolvimento econômico, indústria e turismo", "Tecnologia da informação",
  "Educação / Ensino, pesquisa e extensão"
];
const VINCULOS = ["Efetivos", "Cedidos de outro órgão", "Comissionados", "Terceirizados",
  "Temporários", "Estagiários ou bolsistas", "Não sabe informar"];
const UFS = ["Atuação interestadual", "AC", "AM", "AP", "AL", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
  "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];
const TIPOS_PRODUTO = ["Estatística/indicador", "Pesquisa", "Estudo", "Registro administrativo",
  "Geoespacial", "Big Data", "Acervos e coleções científicas"];
const TIPOS_AJUDA = "Estatística/indicador: tabelas, índices, taxas ou painéis · Pesquisa: levantamento próprio por amostra ou censo · " +
  "Estudo: análise, diagnóstico ou nota técnica · Registro administrativo: cadastro/base da rotina da instituição · " +
  "Geoespacial: mapas, bases cartográficas, imagens, camadas · Big Data: grandes volumes gerados automaticamente · " +
  "Acervos e coleções científicas: materiais e registros de pesquisa preservados e documentados.";
const PERIODICIDADE = ["Contínua", "Mensal", "Trimestral", "Anual", "Plurianual", "Eventual"];
const RECORTES = ["Brasil", "Estado", "Região (intermediária/imediata, meso/microrregião, bacia hidrográfica)",
  "Município", "Distrito/bairro", "Setor censitário", "Lote/imóvel", "Ponto/coordenada", "Matricial (pixel/grade)"];
const RECORTE_AJUDA = "Informe a menor unidade em que o dado é apresentado, não a área total coberta. Imagens, ortofotos e modelos de terreno → Matricial; pontos, endereços ou estações → Ponto/coordenada; polígonos → unidade do polígono (limites municipais → Município; CAR → Lote/imóvel).";
const DIVULGACAO = ["Dados abertos/download", "API/webservice", "Painel ou portal", "Publicação", "Apenas uso interno", "Sob demanda"];
const COMPETENCIAS = [
  "Identificar, avaliar e obter registros administrativos de outras instituições",
  "Identificar, avaliar e obter dados geoespaciais (inclusive imagens de satélite)",
  "Identificar, avaliar e obter outras fontes de Big Data",
  "Construir e manter cadastros e registros estatísticos",
  "Crítica, limpeza e imputação de dados",
  "Integração de dados de fontes diferentes (pareamento, geocodificação)",
  "Análise descritiva e produção de indicadores",
  "Análise estatística avançada (modelos, regressão, séries temporais)",
  "Estimação para pequenas áreas",
  "Análise espacial e geoprocessamento",
  "Ciência de dados e aprendizado de máquina",
  "Proteção de dados e confidencialidade estatística",
  "Metadados, documentação e classificações",
  "Avaliação da qualidade de dados e processos",
  "Controle de qualidade de dados geoespaciais",
  "Padrões de intercâmbio e APIs (por exemplo, SDMX, serviços OGC)",
  "Geração de geoserviços",
  "Visualização e disseminação de dados"
];

function produto(n) {
  const id = `B3_${n}`;
  const cond = n === 1 ? { q: "B3", in: ["Sim"] } : { q: `B3_${n - 1}_f`, in: ["Sim"] };
  return [
    { id: `${id}_titulo`, type: "divider", label: n <= 5 ? `Produto ${n}` : `Produto ${n} · adicional (transcrever em B3b no formulário oficial)`, cond },
    { id, code: `B3.${n}`, label: `Produto ${n} (nome)`, type: "text", cond, req: n === 1,
      help: n === 1 ? "O Produto 1 deve ser o principal produto da instituição; o número de edições em B4 refere-se a ele."
        : n > 5 ? "O Microsoft Forms aceita até cinco produtos. Os produtos 6 a 8 são registrados aqui para consolidação e devem ser transcritos em B3b (nome, tipo, periodicidade, menor recorte e divulgação)." : "" },
    { id: `${id}_a`, code: `B3.${n}.a`, label: `Tipo do Produto ${n}`, type: "radio", options: TIPOS_PRODUTO, other: true, help: TIPOS_AJUDA, cond, req: n === 1 },
    { id: `${id}_b`, code: `B3.${n}.b`, label: `Periodicidade do Produto ${n}`, type: "radio", options: PERIODICIDADE, cond, req: n === 1, inline: true },
    { id: `${id}_c`, code: `B3.${n}.c`, label: `Menor recorte territorial do Produto ${n}`, type: "radio", options: RECORTES, other: true, help: RECORTE_AJUDA, cond, req: n === 1 },
    { id: `${id}_d`, code: `B3.${n}.d`, label: `Como o Produto ${n} é divulgado?`, type: "checkbox", options: DIVULGACAO, help: "Marque todas as que se aplicam.", cond, req: n === 1 },
    { id: `${id}_e`, code: `B3.${n}.e`, label: `O Produto ${n} tem base legal ou uso formal em políticas, repasses ou planejamento?`, type: "radio", options: SIM_NAO_NS, cond, req: n === 1, inline: true },
    ...(n < 8 ? [{ id: `${id}_f`, code: `B3.${n}.f`, label: "Deseja informar outro produto?", type: "radio", options: ["Sim", "Não"], cond, req: true, inline: true }] : [])
  ];
}

const SECOES = [
  {
    id: "inicio", titulo: "Início", icone: "🏁", cor: "#6366f1",
    descricao: "Identifique-se e registre a ciência dos termos. Nenhum campo deste formulário de consolidação é obrigatório; os itens marcados com ★ são obrigatórios no formulário oficial (Microsoft Forms).",
    perguntas: [
      { id: "T1", code: "1", label: "Termos usados neste questionário", type: "checkbox", options: ["Estou ciente"], req: true },
      { id: "T2", code: "2", label: "Termo de Consentimento Livre e Esclarecido (TCLE) – confidencialidade, etapas posteriores e direitos (LGPD)", type: "checkbox", options: ["Estou ciente"], req: true,
        help: "Estudo descritivo, não classificatório; participação voluntária; dados pessoais dos pontos focais mantidos separados da base de respostas; resultados divulgados de forma agregada (sem cruzamentos com menos de cinco instituições)." },
      { id: "T3", code: "3", label: "Manifestação de consentimento – Você concorda em participar?", type: "radio", req: true,
        options: ["Sim, li, compreendi e concordo voluntariamente em participar do levantamento.", "Não concordo em participar (o formulário será encerrado)."] }
    ]
  },
  {
    id: "A", titulo: "A · Instituição", icone: "🏛️", cor: "#0ea5e9",
    descricao: "Bloco A – Identificação da instituição. Mantenha a mesma referência (instituição inteira ou unidade de A2) em todas as respostas.",
    perguntas: [
      { id: "A0", code: "A0", label: "Indique o CNPJ da sua instituição (caso não saiba, siga para a questão seguinte).", type: "text", placeholder: "XX.XXX.XXX/XXXX-XX", help: "Consulta: solucoes.receita.fazenda.gov.br/Servicos/cnpjreva" },
      { id: "A1", code: "A1", label: "Nome da instituição e sigla.", type: "text", req: true, help: "Registrar apenas uma resposta por unidade produtora." },
      { id: "A2", code: "A2", label: "Unidade da instituição que responde a este questionário (diretoria, departamento, núcleo), se for o caso.", type: "text",
        help: "Deixe em branco apenas se a resposta valer para a instituição como um todo." },
      { id: "A3", code: "A3", label: "Unidade da Federação da sede.", type: "radio", options: UFS, req: true, grid: true },
      { id: "A4", code: "A4", label: "Esfera administrativa da instituição.", type: "radio", req: true, other: true,
        options: ["Estadual", "Municipal", "Intermunicipal / consórcio", "Federal", "Interestadual / regional", "Não se aplica (instituição privada ou do terceiro setor)"] },
      { id: "A5", code: "A5", label: "Natureza jurídica da instituição.", type: "radio", req: true, other: true,
        options: ["Administração direta (secretaria, órgão)", "Autarquia", "Fundação pública", "Empresa pública / sociedade de economia mista",
          "Consórcio público", "Empresa privada", "Associação ou fundação privada sem fins lucrativos (terceiro setor)"] },
      { id: "A6", code: "A6", label: "Área de atuação principal da instituição.", type: "radio", options: AREAS, other: true, req: true },
      { id: "A6a", code: "A6a", label: "Outras áreas de atuação da instituição, além da principal.", type: "checkbox", options: AREAS, other: true, help: "Marque todas as que se aplicam." },
      { id: "A7a", code: "A7a", label: "A instituição faz parte do sistema estatístico nacional?", type: "radio", options: SIM_NAO_NS, req: true, inline: true,
        help: "O Sistema Estatístico Nacional (SEN) é regulamentado principalmente pela Lei nº 6.183/1974." },
      { id: "A7b", code: "A7b", label: "A instituição faz parte da Comissão Nacional de Geoinformação (CONGEO)?", type: "radio", options: SIM_NAO_NS, req: true, inline: true,
        help: "Instituída pela Portaria GM/MPO nº 32, de 14/03/2025." },
      { id: "A8", code: "A8", label: "Quantas pessoas da instituição (ou da unidade respondente) trabalham diretamente com produção, gestão ou análise de dados, estatísticas ou geoprocessamento?", type: "radio", req: true, inline: true,
        options: ["Nenhuma dedicada", "1 a 2", "3 a 5", "6 a 10", "11 a 30", "Mais de 30", "Não sabe informar"] },
      { id: "A8a", code: "A8a", label: "Qual é o vínculo das pessoas que trabalham com dados na instituição (ou na unidade respondente)?", type: "checkbox", options: VINCULOS, other: true, req: true, help: "Marque todos os que se aplicam." },
      { id: "A8b", code: "A8b", label: "Qual é o vínculo predominante das pessoas que trabalham com dados?", type: "radio", options: VINCULOS, other: true, req: true },
      { id: "A8c", code: "A8c", label: "Aproximadamente, que proporção dessas pessoas tem formação específica em estatística, geoprocessamento, ciência de dados ou TI?", type: "radio", req: true,
        options: ["Nenhuma", "Uma pequena parte", "Cerca de metade", "Mais da metade", "Todas ou quase todas", "Não sabe informar"], inline: true,
        help: "Considere formação acadêmica (graduação, pós) ou técnica; não apenas cursos pontuais." },
      { id: "A8d", code: "A8d", label: "Quantas pessoas trabalham, no total, na instituição (ou na unidade respondente), considerando todos os vínculos?", type: "radio", req: true, inline: true,
        options: ["Até 20", "21 a 100", "101 a 500", "501 a 2.000", "Mais de 2.000", "Não sabe informar"] },
      { id: "A9", code: "A9", label: "Desde janeiro de 2023, a instituição (ou a unidade respondente) passou por alguma destas mudanças?", type: "checkbox", other: true, req: true,
        options: ["Foi criada", "Resultou de fusão ou incorporação", "Mudou de vinculação ou de secretaria", "Recebeu novas atribuições sobre dados",
          "Perdeu atribuições sobre dados", "Nenhuma dessas mudanças", "Não sabe informar"] }
    ]
  },
  {
    id: "A10", titulo: "A · Contatos", icone: "👥", cor: "#14b8a6",
    descricao: "Bloco A – Identificação do respondente. Dados usados apenas para contato no âmbito do projeto e mantidos separados da base de respostas.",
    perguntas: [
      { id: "A10_t1", type: "divider", label: "Ponto focal estratégico (chefia)" },
      { id: "A10a1", code: "A10a1", label: "Nome", type: "text", req: true },
      { id: "A10a2", code: "A10a2", label: "Cargo/função e área", type: "text" },
      { id: "A10a3", code: "A10a3", label: "E-mail institucional", type: "email", req: true },
      { id: "A10a4", code: "A10a4", label: "Telefone / WhatsApp / Teams", type: "text" },
      { id: "A10_t2", type: "divider", label: "Ponto focal técnico (quem preenche o questionário)" },
      { id: "A10b1", code: "A10b1", label: "Nome", type: "text", req: true },
      { id: "A10b2", code: "A10b2", label: "Cargo/função e área", type: "text", req: true },
      { id: "A10b3", code: "A10b3", label: "E-mail institucional", type: "email", req: true },
      { id: "A10b4", code: "A10b4", label: "Telefone / WhatsApp / Teams", type: "text", req: true }
    ]
  },
  {
    id: "B", titulo: "B · Produção", icone: "📊", cor: "#22c55e",
    descricao: "Bloco B – Produção de dados e informações. Em B2a a B2f marque todos os temas em que a instituição tem dados; em cada domínio sem dados, marque “Não se aplica”.",
    perguntas: [
      { id: "B1", code: "B1", label: "Quais tipos de dados ou informações a instituição produz, mantém ou divulga?", type: "checkbox", other: true, req: true,
        options: ["Estatísticas e indicadores (tabelas, índices, painéis)", "Pesquisas próprias por amostragem ou censitárias",
          "Registros administrativos / cadastros / sistemas de informação", "Dados geoespaciais (mapas, bases cartográficas, imagens, camadas georreferenciadas)",
          "Estudos e análises técnicas baseados em dados"] },
      { id: "B2a", code: "B2a", label: "Áreas temáticas – domínio “Estatísticas sociais e de população”", type: "checkbox", req: true, cols: 2,
        options: ["População", "Trabalho", "Educação", "Saúde", "Rendimento, despesa e consumo", "Proteção social", "Assentamentos humanos e moradia", "Uso do tempo", "Não se aplica"] },
      { id: "B2b", code: "B2b", label: "Áreas temáticas – domínio “Estatísticas econômicas”", type: "checkbox", req: true,
        options: ["Contas e estatísticas macroeconômicas (inclui finanças públicas)", "Estatísticas de empresas",
          "Setoriais (agropecuária, energia, indústria, construção, transporte, comércio, serviços financeiros)", "Comércio internacional", "Preços e custos", "Não se aplica"] },
      { id: "B2c", code: "B2c", label: "Áreas temáticas – domínio “Estatísticas do meio ambiente”", type: "checkbox", req: true, cols: 2,
        options: ["Condições e qualidade ambientais", "Recursos naturais e seu uso", "Resíduos", "Eventos extremos e desastres",
          "Assentamentos humanos e saúde ambiental", "Proteção e gestão ambiental", "Não se aplica"] },
      { id: "B2d", code: "B2d", label: "Áreas temáticas – domínio “Estatísticas de governança”", type: "checkbox", req: true, cols: 2,
        options: ["Não discriminação e igualdade", "Participação política", "Acesso à informação e transparência", "Acesso à justiça",
          "Capacidade de resposta dos entes públicos", "Corrupção", "Confiança", "Segurança e sensação de segurança", "Não se aplica"] },
      { id: "B2e", code: "B2e", label: "Áreas temáticas – domínio “Estatísticas transversais”", type: "checkbox", req: true, cols: 2,
        options: ["Desenvolvimento sustentável", "Direitos humanos", "Gênero", "Grupos populacionais específicos", "Condições de vida, pobreza e desigualdade",
          "Segurança alimentar", "Mudanças climáticas", "Sociedade da informação", "CT&I", "Economia informal", "Economia social e solidária",
          "Cultura, recreação e esporte", "Turismo", "Administração pública", "Estatísticas regionais e para pequenas áreas", "Não se aplica"] },
      { id: "B2f", code: "B2f", label: "Áreas temáticas – domínio “Informação geocientífica”", type: "checkbox", req: true, cols: 2,
        options: ["Cartografia de referência e bases topográficas", "Limites e divisão territorial", "Redes geodésicas e redes de referência cadastral",
          "Imagens de satélite, ortofotos e aerolevantamentos", "Uso e cobertura da terra", "Geologia, solos e relevo", "Recursos hídricos",
          "Cadastro territorial e fundiário", "Endereços e geocodificação", "Não se aplica"] }
    ]
  },
  {
    id: "Bp", titulo: "B · Produtos", icone: "📦", cor: "#84cc16",
    descricao: "B3 – Informe se a instituição produz dados; com “Sim”, liste os produtos (B3a). Até cinco principais produtos vão para o formulário oficial (Produtos 1 a 5). Os Produtos 6 a 8 ficam registrados aqui e são transcritos em B3b.",
    perguntas: [
      { id: "B3", code: "B3", label: "A sua instituição produz, mantém ou divulga dados estatísticos ou geocientíficos?", type: "radio", options: SIM_NAO_NS, req: true, inline: true,
        help: "Se “Não” ou “Não sabe informar”, o formulário oficial pula os produtos e as práticas (B3.1 a B7). Os Produtos abaixo só aparecem com “Sim”." },
      ...produto(1), ...produto(2), ...produto(3), ...produto(4), ...produto(5), ...produto(6), ...produto(7), ...produto(8),
      { id: "B3b_t", type: "divider", label: "Outros produtos", cond: { q: "B3", in: ["Sim"] } },
      { id: "B3b", code: "B3b", label: "Outros produtos de dados ou informação da instituição, além dos cinco acima", type: "textarea", cond: { q: "B3", in: ["Sim"] },
        help: "Para cada produto, informe também tipo, periodicidade, menor recorte e forma de divulgação." }
    ]
  },
  {
    id: "Bq", titulo: "B · Práticas", icone: "🧭", cor: "#eab308",
    descricao: "Bloco B – Práticas de produção e documentação dos dados e uso de fontes alternativas.",
    perguntas: [
      { id: "B4", code: "B4", label: "Quantas edições ou atualizações já teve o principal produto (Produto 1) da sua instituição?", type: "radio", req: true, inline: true,
        options: ["1", "2", "3 a 5", "Mais de 5", "Atualização contínua", "Não sabe informar"], cond: { q: "B3", in: ["Sim"] } },
      { id: "B5", code: "B5", label: "A instituição documenta os seus dados (metadados: origem, conceitos, método, periodicidade, responsável)?", type: "radio", req: true,
        options: ["Não", "Em parte dos produtos", "Na maioria dos produtos", "Em todos, com padrão definido", "Não sabe informar"], cond: { q: "B3", in: ["Sim"] } },
      { id: "B6", code: "B6", label: "A instituição usa classificações e códigos oficiais nos seus dados (códigos de municípios do IBGE, CNAE, CBO, CID)?", type: "radio", req: true, inline: true,
        options: ["Não", "Às vezes", "Na maioria das bases", "Sempre", "Não sabe informar"], cond: { q: "B3", in: ["Sim"] } },
      { id: "B7", code: "B7", label: "Qual é a abrangência territorial dos dados que a instituição produz ou mantém?", type: "checkbox", other: true, req: true, cond: { q: "B3", in: ["Sim"] },
        options: ["Todo o estado", "Parte do estado (regiões, mesorregiões, bacias hidrográficas)", "Mais de um estado",
          "Uma grande região inteira (Norte, Nordeste, Sudeste, Sul ou Centro-Oeste)",
          "Bioma ou ecossistema (Amazônia Legal, Caatinga, Cerrado, Mata Atlântica, Pampa, Pantanal, zona costeira)",
          "Município ou região metropolitana", "Não sabe informar"] },
      { id: "B8", code: "B8", label: "A sua instituição utiliza fontes alternativas de dados para produzir estatísticas, indicadores ou informações geocientíficas?", type: "radio", options: SIM_NAO_NS, req: true, inline: true,
        help: "Fontes alternativas: registros administrativos, Big Data e dados geoespaciais, em contraste com a coleta tradicional por pesquisas amostrais e censos. Quem responde “Sim” preenche C1 a C4, mesmo sem se declarar produtor em B3." }
    ]
  },
  {
    id: "C", titulo: "C · Fontes alternativas", icone: "🛰️", cor: "#f97316",
    descricao: "Bloco C – Uso de fontes alternativas e integração de dados. C1 a C4 aparecem para quem respondeu “Sim” em B8; C5 é respondida por todos.",
    perguntas: [
      { id: "C1", code: "C1", label: "Em que estágio está o uso de cada tipo de fonte para produzir estatísticas, indicadores ou informação geocientífica?", type: "matrix", req: true,
        cond: { q: "B8", in: ["Sim"] },
        cols: ["Não usa e não planeja", "Planeja / avalia usar", "Usa pontualmente", "Usa regularmente", "Não sabe"],
        rows: ["Registros administrativos próprios", "Registros administrativos de outras instituições", "Telefonia móvel / dados de deslocamento",
          "Transações eletrônicas (notas fiscais, cartões, pagamentos)", "Sensores e Internet das Coisas (clima, tráfego, energia, água)",
          "Dados da internet (raspagem de preços, anúncios, redes sociais)", "Dados de plataformas digitais (mobilidade, comércio, serviços)",
          "Imagens de satélite e sensoriamento remoto", "Aerolevantamentos, drones, LiDAR", "Bases cartográficas de referência, temáticas ou cadastrais/fundiárias",
          "Redes geodésicas de referência e redes de referência cadastrais e fundiárias", "Serviços de posicionamento (RBMC, RBMC-IP/NTRIP, PPP, RMPG)",
          "Cadastros georreferenciados / endereços geocodificados", "Dados colaborativos (crowdsourcing, OpenStreetMap)"] },
      { id: "C1a", code: "C1.a", label: "Se houver outra(s) fonte(s) alternativa(s), especifique e indique em que estágio está o uso de cada uma", type: "textarea", cond: { q: "B8", in: ["Sim"] } },
      { id: "C2", code: "C2", label: "A instituição combina (integra) dados de fontes diferentes para produzir informação?", type: "radio", req: true, inline: true,
        options: ["Não", "Sim, eventualmente", "Sim, como rotina de produção", "Não sabe informar"], cond: { q: "B8", in: ["Sim"] } },
      { id: "C2a", code: "C2a", label: "Se sim, como faz a integração de dados de fontes diferentes?", type: "checkbox", other: true, req: true,
        cond: { q: "C2", in: ["Sim, eventualmente", "Sim, como rotina de produção"] },
        options: ["Cruzamento por identificador comum (CPF, CNPJ, código)", "Pareamento probabilístico (sem identificador único)", "Geocodificação / sobreposição espacial",
          "Combinação de pesquisa e registro administrativo", "Modelos estatísticos ou de aprendizado de máquina", "Não sabe informar"] },
      { id: "C3", code: "C3", label: "Com quais instituições a instituição troca dados de forma regular?", type: "checkbox", other: true, req: true, cols: 2,
        cond: { q: "B8", in: ["Sim"] }, help: "Envio ou recebimento de dados por qualquer meio: arquivos, acesso a bases de outra instituição ou intercâmbio automatizado (API/webservice).",
        options: ["Outros órgãos do próprio estado", "IBGE", "Outros órgãos federais", "Municípios", "Universidades", "Setor privado",
          "Organismos internacionais", "Não troca dados regularmente", "Não sabe informar"] },
      { id: "C4", code: "C4", label: "Avalie o impacto de cada fator na capacidade da instituição de utilizar e integrar fontes alternativas de dados", type: "matrix", req: true,
        cond: { q: "B8", in: ["Sim"] },
        cols: ["Impacto muito alto", "Impacto alto", "Impacto moderado", "Pouco impacto", "Sem impacto", "Não sabe avaliar", "Não se aplica"],
        rows: ["Dificuldade de acesso a dados de outras instituições (convênios, acordos)", "Restrições legais, de sigilo ou da LGPD",
          "Qualidade ou cobertura insuficiente dos dados disponíveis", "Falta de padrões, de identificadores comuns ou de documentação",
          "Falta de pessoal qualificado", "Infraestrutura tecnológica insuficiente (equipamentos, armazenamento, software)", "Custo de aquisição de dados ou de licenças",
          "Restrição orçamentária ou falta de recursos financeiros", "Falta de métodos ou de referências técnicas",
          "Baixa prioridade institucional ou falta de apoio da gestão", "Descontinuidade de projetos e de equipes"] },
      { id: "C4a", code: "C4.a", label: "Se houver outro(s) fator(es), especifique e avalie o impacto de cada um", type: "textarea", cond: { q: "B8", in: ["Sim"] } },
      { id: "C5_t", type: "divider", label: "Intenção de uso de fontes alternativas" },
      { id: "C5", code: "C5", label: "Há algum uso de fontes alternativas que a instituição gostaria de implantar nos próximos dois anos?", type: "radio", options: SIM_NAO_NS, req: true, inline: true },
      { id: "C5a", code: "C5a", label: "Se sim, quais fontes alternativas a instituição gostaria de implantar nos próximos dois anos?", type: "textarea", cond: { q: "C5", in: ["Sim"] } }
    ]
  },
  {
    id: "D", titulo: "D · Governança", icone: "🛡️", cor: "#ef4444",
    descricao: "Bloco D – Governança, infraestrutura e práticas de gestão de dados.",
    perguntas: [
      { id: "D1_9", code: "D1–D9", label: "Para cada afirmação, indique a situação atual da instituição", type: "matrix", req: true,
        help: "Não existe = nada nesse sentido · Em implantação = iniciada (aprovada, em elaboração ou em teste), ainda sem uso · Existe parcialmente = em uso, mas cobre só parte das áreas/bases ou sem regularidade · Existe e funciona = cobre a instituição como um todo e é aplicada regularmente. Use “Não se aplica” só quando a afirmação não fizer sentido (ex.: D8 sem dados geoespaciais).",
        cols: ["Não existe", "Em implantação", "Existe parcialmente", "Existe e funciona", "Não sabe", "Não se aplica"],
        rows: ["D1. Há uma área formalmente responsável por dados, estatística ou geoinformação", "D2. Há política, plano ou norma interna de gestão de dados",
          "D3. Há inventário ou catálogo das bases de dados da instituição", "D4. Há procedimentos documentados de controle de qualidade dos dados",
          "D5. Há acordos formais de compartilhamento de dados com outras instituições", "D6. Dados são disponibilizados em formato aberto ou por API/webservice",
          "D7. Há regras e técnicas de proteção de dados pessoais (anonimização, controle de acesso)",
          "D8. Os dados geoespaciais seguem padrões nacionais (ET-EDGV, metadados MGB/INDE)", "D9. Há política de cópia de segurança e guarda de longo prazo"] },
      { id: "D10", code: "D10", label: "A instituição participa de algum colegiado ou iniciativa ligada a dados, estatística ou geoinformação?", type: "radio", options: ["Não", "Sim", "Não sabe informar"], req: true, inline: true,
        help: "Colegiados (comissão/conselho de cartografia ou estatística, comitê de governança de dados, CONCAR/CONGEO) e infraestruturas de dados (ex.: INDE)." },
      { id: "D10a", code: "D10a", label: "De qual(is) colegiado(s) ou iniciativa(s) a instituição participa?", type: "textarea", cond: { q: "D10", in: ["Sim"] } },
      { id: "D11", code: "D11", label: "Quais recursos tecnológicos a instituição utiliza efetivamente na produção, gestão ou análise de dados?", type: "checkbox", other: true, req: true,
        help: "Apenas recursos usados de forma regular, não os apenas disponíveis.",
        options: ["Planilhas eletrônicas (Excel, LibreOffice Calc, Google Planilhas…)", "Banco de dados relacional (PostgreSQL, Oracle, SQL Server…)",
          "Banco de dados espacial (PostGIS, Oracle Spatial…)", "SIG livre (QGIS, outros)", "SIG proprietário (ArcGIS, outros)",
          "Linguagens de programação para análise de dados (R, Python, outras)", "Softwares estatísticos (SAS, SPSS, Stata, outros)",
          "Ferramentas de BI e painéis (Power BI, Tableau, outros)", "Computação em nuvem e ambientes de notebooks (Google Colab, Jupyter, Google Earth Engine)",
          "Plataforma de big data ou processamento distribuído", "Ferramentas de IA generativa ou de aprendizado de máquina",
          "Plataformas de GeoIA (SIG + IA) ou modelos fundacionais geoespaciais (GFMs)", "Nenhum dos recursos listados anteriormente", "Não sabe informar"] },
      { id: "D12", code: "D12", label: "Desde 2023, como evoluiu o orçamento disponível para as atividades de dados, estatística ou geoinformação?", type: "radio", req: true,
        options: ["Aumentou", "Manteve-se estável", "Diminuiu", "Não há orçamento específico para essas atividades", "Não sabe informar"],
        help: "Considere todos os recursos (pessoal, equipamentos, softwares, compra de dados, serviços), mesmo sem rubrica própria." },
      { id: "D13", code: "D13", label: "Quais fontes de recursos financiam essas atividades?", type: "checkbox", other: true, req: true,
        options: ["Orçamento próprio da instituição (tesouro estadual ou municipal)", "Convênios ou parcerias com outros órgãos públicos",
          "Financiamento externo (organismos internacionais, bancos de desenvolvimento)", "Agências de fomento ou projetos de pesquisa",
          "Contratos ou recursos privados", "Não há recursos específicos", "Não sabe informar"] }
    ]
  },
  {
    id: "E", titulo: "E · Capacitação", icone: "🎓", cor: "#a855f7",
    descricao: "Bloco E – Capacidades e necessidades de capacitação. Considere a equipe como um todo, não uma pessoa específica.",
    perguntas: [
      { id: "E1a", code: "E1a", label: "Para cada competência, indique o nível atual da equipe", type: "matrix", req: true,
        help: "Nenhum = a equipe não usa · Básico = usou pontualmente ou em teste, com apoio externo · Intermediário = aplica regularmente, sem apoio externo · Avançado = aplica regularmente e já desenvolveu método próprio ou capacita outras instituições.",
        cols: ["Nenhum", "Básico", "Intermediário", "Avançado", "Não se aplica", "Não sei avaliar"], rows: COMPETENCIAS },
      { id: "E1b", code: "E1b", label: "Para cada competência, indique a prioridade de capacitar a equipe nos próximos dois anos", type: "matrix", req: true, maxCol: { col: "Alta", max: 5 },
        help: "Marque prioridade “Alta” em no máximo cinco competências.",
        cols: ["Baixa", "Média", "Alta", "Não se aplica", "Não sei avaliar"], rows: COMPETENCIAS },
      { id: "E2", code: "E2", label: "Se a equipe for capacitada nas competências priorizadas, a instituição teria condições de aplicar o que for aprendido (recursos, infraestrutura e autonomia)?", type: "radio", req: true, inline: true,
        options: ["Sim", "Em parte", "Não", "Não sabe informar"] },
      { id: "E2a", code: "E2a", label: "Se “Em parte” ou “Não”, qual é a principal limitação?", type: "radio", other: true, req: true, cond: { q: "E2", in: ["Em parte", "Não"] },
        options: ["Orçamento", "Infraestrutura tecnológica", "Rotatividade ou vínculo da equipe", "Apoio da gestão", "Restrições legais ou administrativas"] },
      { id: "E3", code: "E3", label: "Quais formatos de capacitação funcionam melhor para a equipe?", type: "checkbox", other: true, req: true, max: 3, cols: 2, help: "Marque até três.",
        options: ["Cursos on-line com tutor (ao vivo)", "Cursos on-line autoinstrucionais", "Oficinas práticas presenciais", "Mentoria ou acompanhamento técnico",
          "Comunidades de prática / grupos de trabalho", "Intercâmbio técnico entre instituições", "Seminários e webinários", "Materiais de referência (manuais, guias, código)"] },
      { id: "E4", code: "E4", label: "A equipe poderia participar de atividades presenciais fora da cidade (com custeio do projeto, quando houver)?", type: "radio", req: true, inline: true,
        options: ["Sim", "Sim, com restrições", "Não", "Não sabe informar"] },
      { id: "E5", code: "E5", label: "A instituição já tem parcerias de capacitação ou pesquisa na área de dados (universidades, IBGE, outros)? Se sim, quais?", type: "textarea" },
      { id: "E5a", code: "E5a", label: "Nos últimos dois anos, a instituição recebeu alguma capacitação formal, oferecida por outra instituição, sobre o uso de fontes alternativas de dados?", type: "radio", options: SIM_NAO_NS, req: true, inline: true,
        help: "Cursos, oficinas, treinamentos ou outras atividades estruturadas de formação." },
      { id: "E5b_t", type: "divider", label: "Até duas capacitações mais relevantes recebidas nos últimos 2 anos", cond: { q: "E5a", in: ["Sim"] } },
      { id: "E5b1", code: "E5b1", label: "Instituição responsável pela oferta da Capacitação 1", type: "text", req: true, cond: { q: "E5a", in: ["Sim"] } },
      { id: "E5b2", code: "E5b2", label: "Tema principal da Capacitação 1", type: "text", req: true, cond: { q: "E5a", in: ["Sim"] } },
      { id: "E5b3", code: "E5b3", label: "Instituição responsável pela oferta da Capacitação 2", type: "text", cond: { q: "E5a", in: ["Sim"] } },
      { id: "E5b4", code: "E5b4", label: "Tema principal da Capacitação 2", type: "text", cond: { q: "E5a", in: ["Sim"] } }
    ]
  },
  {
    id: "F", titulo: "F · Cooperação", icone: "🤝", cor: "#ec4899",
    descricao: "Bloco F – Articulação e cooperação.",
    perguntas: [
      { id: "F1a", code: "F1a", label: "A instituição participa de uma rede de articulação ou grupo de trabalho entre produtores de dados?", type: "radio", options: SIM_NAO_NS, req: true, inline: true },
      { id: "F1b", code: "F1b", label: "A instituição teria interesse em participar de uma rede de articulação ou grupo de trabalho entre produtores de dados, coordenado pela Aceleradora/IBGE?", type: "radio", options: ["Sim", "Talvez", "Não"], req: true, inline: true },
      { id: "F2", code: "F2", label: "Em quais temas?", type: "textarea" },
      { id: "F3", code: "F3", label: "A instituição tem experiência ou boa prática com fontes alternativas que poderia compartilhar com outros produtores? Se sim, descreva brevemente.", type: "textarea" },
      { id: "F4", code: "F4", label: "A instituição aceitaria participar de uma entrevista em profundidade nos próximos meses (etapa qualitativa)?", type: "radio", options: ["Sim", "Talvez", "Não"], req: true, inline: true },
      { id: "F5", code: "F5", label: "Indique outras instituições da sua região que produzem dados relevantes e deveriam ser consultadas (nome e, se possível, contato).", type: "textarea" },
      { id: "F6", code: "F6", label: "Autoriza a identificação nominal da instituição em sínteses de boas práticas do projeto?", type: "radio", options: ["Sim", "Não"], req: true, inline: true },
      { id: "F7", code: "F7", label: "A instituição aceita ser contatada pelo IBGE para futuras atualizações deste cadastro?", type: "radio", options: ["Sim", "Não"], req: true, inline: true },
      { id: "F8", code: "F8", label: "Você teria algum comentário ou sugestão acerca desta pesquisa?", type: "textarea" }
    ]
  }
];
