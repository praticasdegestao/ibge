-- =====================================================================
-- Script do banco – Questionário "Mapeamento dos produtores de dados" (IBGE/ENCE)
-- RESPOSTA ÚNICA: Embrapa Mandioca e Fruticultura, com histórico de ajustes
-- Projeto Supabase: ibge  (id: wpyqlxjtocydnbpupefm)
-- Como usar: Supabase > SQL Editor > New query > colar tudo e clicar em Run.
-- Pode ser executado mais de uma vez: nunca sobrescreve ajustes já confirmados.
-- =====================================================================

-- 1) Tabela de respostas ------------------------------------------------
create table if not exists public.respostas_questionario (
    id                 uuid primary key default gen_random_uuid(),
    nome_respondente   text,                               -- quem confirmou o último ajuste
    instituicao        text,
    unidade            text,
    respostas          jsonb not null default '{}'::jsonb,
    secoes_preenchidas text[] default '{}',
    percentual         smallint default 0,
    criado_em          timestamptz not null default now(),
    atualizado_em      timestamptz not null default now()
);
alter table public.respostas_questionario add column if not exists instituicao text;
alter table public.respostas_questionario add column if not exists unidade text;
alter table public.respostas_questionario add column if not exists percentual smallint default 0;
alter table public.respostas_questionario add column if not exists chave text;
create unique index if not exists uq_resp_chave on public.respostas_questionario (chave) where chave is not null;

comment on column public.respostas_questionario.chave is 'Identificador da resposta oficial. A página só lê e edita a linha com chave = embrapa-mandioca-fruticultura';
comment on column public.respostas_questionario.nome_respondente is 'Nome de quem confirmou o último ajuste';

-- 2) Histórico de ajustes -------------------------------------------------
create table if not exists public.historico_ajustes (
    id               uuid primary key default gen_random_uuid(),
    resposta_id      uuid not null references public.respostas_questionario(id) on delete cascade,
    nome_respondente text,
    comentario       text,
    alteracoes       jsonb not null default '[]'::jsonb,  -- [{id, codigo, pergunta, secao, antes, depois}]
    qtd_alteracoes   int default 0,
    respostas_depois jsonb,                               -- cópia completa após o ajuste (permite restaurar versões)
    criado_em        timestamptz not null default now()
);
create index if not exists idx_hist_resp on public.historico_ajustes (resposta_id, criado_em desc);

-- 3) "atualizado_em" automático ------------------------------------------
create or replace function public.fn_set_atualizado_em()
returns trigger language plpgsql set search_path = public as $$
begin
    new.atualizado_em := now();
    return new;
end;
$$;
drop trigger if exists trg_resp_atualizado on public.respostas_questionario;
create trigger trg_resp_atualizado before update on public.respostas_questionario
    for each row execute function public.fn_set_atualizado_em();

-- 4) Segurança: só a resposta oficial pode ser lida e editada -------------
alter table public.respostas_questionario enable row level security;
alter table public.historico_ajustes      enable row level security;

drop policy if exists "anon_insere" on public.respostas_questionario;   -- versão anterior permitia novas respostas
drop policy if exists "anon_le"     on public.respostas_questionario;
drop policy if exists "anon_edita"  on public.respostas_questionario;

create policy "anon_le" on public.respostas_questionario
    for select to anon, authenticated using (chave = 'embrapa-mandioca-fruticultura');
create policy "anon_edita" on public.respostas_questionario
    for update to anon, authenticated
    using (chave = 'embrapa-mandioca-fruticultura') with check (chave = 'embrapa-mandioca-fruticultura');

revoke insert, delete on public.respostas_questionario from anon, authenticated;
grant select, update on public.respostas_questionario to anon, authenticated;

drop policy if exists "hist_le"    on public.historico_ajustes;
drop policy if exists "hist_insere" on public.historico_ajustes;
create policy "hist_le" on public.historico_ajustes
    for select to anon, authenticated using (true);
create policy "hist_insere" on public.historico_ajustes
    for insert to anon, authenticated
    with check (exists (select 1 from public.respostas_questionario r
                        where r.id = resposta_id and r.chave = 'embrapa-mandioca-fruticultura'));
revoke update, delete on public.historico_ajustes from anon, authenticated;
grant select, insert on public.historico_ajustes to anon, authenticated;

-- 5) Carga da resposta oficial (somente se ainda não existir) ---------------
do $carga$
declare
    v_base  jsonb := $json${
 "T1": [
  "Estou ciente"
 ],
 "T2": [
  "Estou ciente"
 ],
 "T3": "Sim, li, compreendi e concordo voluntariamente em participar do levantamento.",
 "A0": "00.348.003/0001-10",
 "A1": "Empresa Brasileira de Pesquisa Agropecuária – Embrapa",
 "A2": "Embrapa Mandioca e Fruticultura (CNPMF) – Cruz das Almas/BA – Núcleo de Ações Estratégicas",
 "A3": "BA",
 "A4": "Federal",
 "A5": "Empresa pública / sociedade de economia mista",
 "A6": "Agricultura e desenvolvimento rural",
 "A6a": [
  "Educação / Ensino, pesquisa e extensão",
  "Meio ambiente e recursos hídricos",
  "Planejamento, estatística e pesquisa"
 ],
 "A7a": "Não sabe informar",
 "A7b": "Não sabe informar",
 "A8": "6 a 10",
 "A8a": [
  "Efetivos",
  "Estagiários ou bolsistas"
 ],
 "A8b": "Efetivos",
 "A8c": "Mais da metade",
 "A8d": "101 a 500",
 "A9": [
  "Nenhuma dessas mudanças"
 ],
 "A10a1": "Francisco Ferraz Laranjeira Barbosa",
 "A10a2": "Chefe-geral – Embrapa Mandioca e Fruticultura",
 "A10a3": "",
 "A10a4": "(75) 3312-8048 (PABX da Unidade)",
 "A10b1": "[Nome do ponto focal técnico]",
 "A10b2": "Analista/Pesquisador – Núcleo de Ações Estratégicas (estatísticas e inteligência de mercado)",
 "A10b3": "",
 "A10b4": "(75) 3312-8048",
 "B1": [
  "Estatísticas e indicadores (tabelas, índices, painéis)",
  "Registros administrativos / cadastros / sistemas de informação",
  "Dados geoespaciais (mapas, bases cartográficas, imagens, camadas georreferenciadas)",
  "Estudos e análises técnicas baseados em dados",
  "Outro"
 ],
 "B1__outro": "Acervos científicos (Bancos Ativos de Germoplasma de mandioca e fruteiras) e dados agrometeorológicos e experimentais",
 "B2a": [
  "Não se aplica"
 ],
 "B2b": [
  "Setoriais (agropecuária, energia, indústria, construção, transporte, comércio, serviços financeiros)",
  "Comércio internacional",
  "Preços e custos"
 ],
 "B2c": [
  "Condições e qualidade ambientais",
  "Recursos naturais e seu uso",
  "Eventos extremos e desastres"
 ],
 "B2d": [
  "Não se aplica"
 ],
 "B2e": [
  "Desenvolvimento sustentável",
  "Segurança alimentar",
  "Mudanças climáticas",
  "CT&I",
  "Estatísticas regionais e para pequenas áreas"
 ],
 "B2f": [
  "Uso e cobertura da terra",
  "Geologia, solos e relevo",
  "Recursos hídricos"
 ],
 "B3": "Sim",
 "B3_1": "Estatísticas nacionais e internacionais de produção e mercado de mandioca e frutas (dados.cnpmf.embrapa.br) – abacaxi, banana, laranja, limão, mamão, mandioca, manga, maracujá e tangerina",
 "B3_1_a": "Estatística/indicador",
 "B3_1_b": "Anual",
 "B3_1_c": "Brasil",
 "B3_1_d": [
  "Dados abertos/download",
  "Painel ou portal"
 ],
 "B3_1_e": "Sim",
 "B3_1_f": "Sim",
 "B3_2": "Zoneamento Agrícola de Risco Climático (ZARC) – banana, citros, abacaxi e mandioca (coordenação técnica/participação da Unidade)",
 "B3_2_a": "Geoespacial",
 "B3_2_b": "Anual",
 "B3_2_c": "Município",
 "B3_2_d": [
  "Painel ou portal",
  "Publicação",
  "API/webservice"
 ],
 "B3_2_e": "Sim",
 "B3_2_f": "Sim",
 "B3_3": "Boletim meteorológico mensal da estação agrometeorológica de Cruz das Almas",
 "B3_3_a": "Estatística/indicador",
 "B3_3_b": "Mensal",
 "B3_3_c": "Ponto/coordenada",
 "B3_3_d": [
  "Publicação"
 ],
 "B3_3_e": "Não",
 "B3_3_f": "Sim",
 "B3_4": "Bancos Ativos de Germoplasma (BAG) de mandioca e fruteiras tropicais (ex.: BAG Mandioca, cerca de 1.280 acessos)",
 "B3_4_a": "Acervos e coleções científicas",
 "B3_4_b": "Contínua",
 "B3_4_c": "Outro",
 "B3_4_c__outro": "Acesso de germoplasma (com coordenada de origem, quando disponível)",
 "B3_4_d": [
  "Painel ou portal",
  "Sob demanda"
 ],
 "B3_4_e": "Sim",
 "B3_4_f": "Sim",
 "B3_5": "Sistemas de produção, coeficientes técnicos, custos e rentabilidade de mandioca e frutas (série Sistemas de Produção – ex.: Sistema de Produção de Mandioca no Semiárido)",
 "B3_5_a": "Estudo",
 "B3_5_b": "Eventual",
 "B3_5_c": "Região (intermediária/imediata, meso/microrregião, bacia hidrográfica)",
 "B3_5_d": [
  "Publicação",
  "Dados abertos/download"
 ],
 "B3_5_e": "Não",
 "B3_5_f": "Sim",
 "B3_6": "Dados técnicos de experimentos de P&D em mandioca e frutas (mamão, abacaxi, citros, banana e maracujá) – ensaios de cultivares, manejo, fitossanidade, solos e irrigação, divulgados em Boletins de Pesquisa e Desenvolvimento, Circulares e Comunicados Técnicos, artigos científicos e anais da Jornada Científica (repositórios Alice e Infoteca-e)",
 "B3_6_a": "Acervos e coleções científicas",
 "B3_6_b": "Contínua",
 "B3_6_c": "Ponto/coordenada",
 "B3_6_d": [
  "Publicação",
  "Dados abertos/download"
 ],
 "B3_6_e": "Não sabe informar",
 "B3_6_f": "Sim",
 "B3_7": "Dados de transferência de tecnologia – unidades demonstrativas e de observação, dias de campo, cursos e capacitações (presenciais e e-Campo), Rede Reniva de manivas-semente e Ater+ Mandioca, divulgados em Comunicados Técnicos, relatórios anuais de TT da Embrapa e no informativo Raiz & Fruto",
 "B3_7_a": "Registro administrativo",
 "B3_7_b": "Anual",
 "B3_7_c": "Município",
 "B3_7_d": [
  "Publicação",
  "Painel ou portal"
 ],
 "B3_7_e": "Sim",
 "B3_7_f": "Sim",
 "B3_8": "Publicações socioeconômicas em mandioca e frutas – riscos agrícolas, avaliação de impactos econômicos, sociais e ambientais de tecnologias, estudos de cadeias produtivas e análise de cenários e tendências (série Documentos e Boletins de P&D: ex. Fruticultura tropical: potenciais riscos e seus impactos; Avaliação dos impactos das tecnologias da Unidade; Estudo prospectivo da produção de mandioca; Planos estratégicos do mamoeiro e do abacaxi; Polos de produção de mamão; Expansão do cinturão citrícola)",
 "B3_8_a": "Estudo",
 "B3_8_b": "Anual",
 "B3_8_c": "Região (intermediária/imediata, meso/microrregião, bacia hidrográfica)",
 "B3_8_d": [
  "Publicação",
  "Dados abertos/download"
 ],
 "B3_8_e": "Sim",
 "B3b": "Produto 6 – Dados técnicos de experimentos de P&D em mandioca e frutas (mamão, abacaxi, citros, banana, maracujá): Acervos e coleções científicas; Contínua; Ponto/coordenada; Publicação e dados abertos (Alice/Infoteca-e).\nProduto 7 – Dados de transferência de tecnologia (unidades demonstrativas, dias de campo, capacitações, Rede Reniva, Ater+ Mandioca): Registro administrativo; Anual; Município; Publicação e portal.\nProduto 8 – Publicações socioeconômicas (riscos agrícolas, avaliação de impactos, cadeias produtivas, cenários e tendências): Estudo; Anual; Região; Publicação e dados abertos.\nOutros – Mapeamento de unidades de produção com variedades de mandioca recomendadas pela Embrapa (Caatinga e Mata Atlântica): Geoespacial; Eventual; Ponto/coordenada; Publicação.",
 "B4": "Mais de 5",
 "B5": "Em parte dos produtos",
 "B6": "Na maioria das bases",
 "B7": [
  "Mais de um estado",
  "Bioma ou ecossistema (Amazônia Legal, Caatinga, Cerrado, Mata Atlântica, Pampa, Pantanal, zona costeira)",
  "Outro"
 ],
 "B7__outro": "Todo o território nacional (ZARC e estatísticas nacionais) e dados internacionais (comparações entre países)",
 "B8": "Sim",
 "C1": {
  "Registros administrativos próprios": "Usa regularmente",
  "Registros administrativos de outras instituições": "Usa regularmente",
  "Telefonia móvel / dados de deslocamento": "Não usa e não planeja",
  "Transações eletrônicas (notas fiscais, cartões, pagamentos)": "Não usa e não planeja",
  "Sensores e Internet das Coisas (clima, tráfego, energia, água)": "Usa regularmente",
  "Dados da internet (raspagem de preços, anúncios, redes sociais)": "Planeja / avalia usar",
  "Dados de plataformas digitais (mobilidade, comércio, serviços)": "Não usa e não planeja",
  "Imagens de satélite e sensoriamento remoto": "Usa pontualmente",
  "Aerolevantamentos, drones, LiDAR": "Usa pontualmente",
  "Bases cartográficas de referência, temáticas ou cadastrais/fundiárias": "Usa regularmente",
  "Redes geodésicas de referência e redes de referência cadastrais e fundiárias": "Não usa e não planeja",
  "Serviços de posicionamento (RBMC, RBMC-IP/NTRIP, PPP, RMPG)": "Não sabe",
  "Cadastros georreferenciados / endereços geocodificados": "Planeja / avalia usar",
  "Dados colaborativos (crowdsourcing, OpenStreetMap)": "Planeja / avalia usar"
 },
 "C1a": "Séries históricas diárias de estações meteorológicas (INMET, ANA e redes estaduais) e grades climáticas interpoladas – usa regularmente (base do ZARC). Estatísticas de comércio exterior (Comex Stat) e da FAO – usa regularmente.",
 "C2": "Sim, como rotina de produção",
 "C2a": [
  "Cruzamento por identificador comum (CPF, CNPJ, código)",
  "Geocodificação / sobreposição espacial",
  "Modelos estatísticos ou de aprendizado de máquina",
  "Outro"
 ],
 "C2a__outro": "Modelos de balanço hídrico e simulação de risco climático (ZARC) combinando clima, solo e fenologia por município",
 "C3": [
  "IBGE",
  "Outros órgãos federais",
  "Outros órgãos do próprio estado",
  "Universidades",
  "Organismos internacionais"
 ],
 "C4": {
  "Dificuldade de acesso a dados de outras instituições (convênios, acordos)": "Impacto moderado",
  "Restrições legais, de sigilo ou da LGPD": "Pouco impacto",
  "Qualidade ou cobertura insuficiente dos dados disponíveis": "Impacto alto",
  "Falta de padrões, de identificadores comuns ou de documentação": "Impacto moderado",
  "Falta de pessoal qualificado": "Impacto alto",
  "Infraestrutura tecnológica insuficiente (equipamentos, armazenamento, software)": "Impacto moderado",
  "Custo de aquisição de dados ou de licenças": "Impacto moderado",
  "Restrição orçamentária ou falta de recursos financeiros": "Impacto alto",
  "Falta de métodos ou de referências técnicas": "Pouco impacto",
  "Baixa prioridade institucional ou falta de apoio da gestão": "Pouco impacto",
  "Descontinuidade de projetos e de equipes": "Impacto alto"
 },
 "C4a": "Ausência de estatísticas oficiais por cultivar e por sistema de produção (irrigado/sequeiro) para fruteiras e mandioca – impacto alto.",
 "C5": "Sim",
 "C5a": "Imagens de satélite (Sentinel-2/Landsat) com aprendizado de máquina para mapear áreas de banana, citros, mamão e mandioca; cruzamento com o CAR; preços de atacado (Ceasas/Prohort-Conab) e raspagem de preços no varejo; sensores IoT em campos experimentais e de produtores parceiros.",
 "D1_9": {
  "D1. Há uma área formalmente responsável por dados, estatística ou geoinformação": "Existe e funciona",
  "D2. Há política, plano ou norma interna de gestão de dados": "Existe parcialmente",
  "D3. Há inventário ou catálogo das bases de dados da instituição": "Existe parcialmente",
  "D4. Há procedimentos documentados de controle de qualidade dos dados": "Existe parcialmente",
  "D5. Há acordos formais de compartilhamento de dados com outras instituições": "Existe parcialmente",
  "D6. Dados são disponibilizados em formato aberto ou por API/webservice": "Existe parcialmente",
  "D7. Há regras e técnicas de proteção de dados pessoais (anonimização, controle de acesso)": "Existe e funciona",
  "D8. Os dados geoespaciais seguem padrões nacionais (ET-EDGV, metadados MGB/INDE)": "Existe parcialmente",
  "D9. Há política de cópia de segurança e guarda de longo prazo": "Existe e funciona"
 },
 "D10": "Sim",
 "D10a": "Rede do Programa Nacional de Zoneamento Agrícola de Risco Climático (MAPA/Embrapa); Plano de Dados Abertos e Repositório de Dados de Pesquisa da Embrapa; Câmaras setoriais e fóruns estaduais da mandioca e da fruticultura. [VERIFICAR participação formal em CONCAR/CONGEO/INDE]",
 "D11": [
  "Planilhas eletrônicas (Excel, LibreOffice Calc, Google Planilhas…)",
  "Banco de dados relacional (PostgreSQL, Oracle, SQL Server…)",
  "SIG livre (QGIS, outros)",
  "SIG proprietário (ArcGIS, outros)",
  "Linguagens de programação para análise de dados (R, Python, outras)",
  "Softwares estatísticos (SAS, SPSS, Stata, outros)",
  "Ferramentas de BI e painéis (Power BI, Tableau, outros)",
  "Computação em nuvem e ambientes de notebooks (Google Colab, Jupyter, Google Earth Engine)"
 ],
 "D12": "Manteve-se estável",
 "D13": [
  "Orçamento próprio da instituição (tesouro estadual ou municipal)",
  "Convênios ou parcerias com outros órgãos públicos",
  "Agências de fomento ou projetos de pesquisa",
  "Contratos ou recursos privados"
 ],
 "E1a": {
  "Identificar, avaliar e obter registros administrativos de outras instituições": "Intermediário",
  "Identificar, avaliar e obter dados geoespaciais (inclusive imagens de satélite)": "Intermediário",
  "Identificar, avaliar e obter outras fontes de Big Data": "Básico",
  "Construir e manter cadastros e registros estatísticos": "Intermediário",
  "Crítica, limpeza e imputação de dados": "Intermediário",
  "Integração de dados de fontes diferentes (pareamento, geocodificação)": "Intermediário",
  "Análise descritiva e produção de indicadores": "Avançado",
  "Análise estatística avançada (modelos, regressão, séries temporais)": "Avançado",
  "Estimação para pequenas áreas": "Básico",
  "Análise espacial e geoprocessamento": "Intermediário",
  "Ciência de dados e aprendizado de máquina": "Básico",
  "Proteção de dados e confidencialidade estatística": "Intermediário",
  "Metadados, documentação e classificações": "Básico",
  "Avaliação da qualidade de dados e processos": "Intermediário",
  "Controle de qualidade de dados geoespaciais": "Básico",
  "Padrões de intercâmbio e APIs (por exemplo, SDMX, serviços OGC)": "Básico",
  "Geração de geoserviços": "Básico",
  "Visualização e disseminação de dados": "Intermediário"
 },
 "E1b": {
  "Identificar, avaliar e obter registros administrativos de outras instituições": "Média",
  "Identificar, avaliar e obter dados geoespaciais (inclusive imagens de satélite)": "Alta",
  "Identificar, avaliar e obter outras fontes de Big Data": "Alta",
  "Construir e manter cadastros e registros estatísticos": "Baixa",
  "Crítica, limpeza e imputação de dados": "Média",
  "Integração de dados de fontes diferentes (pareamento, geocodificação)": "Alta",
  "Análise descritiva e produção de indicadores": "Baixa",
  "Análise estatística avançada (modelos, regressão, séries temporais)": "Média",
  "Estimação para pequenas áreas": "Média",
  "Análise espacial e geoprocessamento": "Média",
  "Ciência de dados e aprendizado de máquina": "Alta",
  "Proteção de dados e confidencialidade estatística": "Baixa",
  "Metadados, documentação e classificações": "Média",
  "Avaliação da qualidade de dados e processos": "Média",
  "Controle de qualidade de dados geoespaciais": "Média",
  "Padrões de intercâmbio e APIs (por exemplo, SDMX, serviços OGC)": "Alta",
  "Geração de geoserviços": "Média",
  "Visualização e disseminação de dados": "Média"
 },
 "E2": "Em parte",
 "E2a": "Orçamento",
 "E3": [
  "Oficinas práticas presenciais",
  "Mentoria ou acompanhamento técnico",
  "Cursos on-line com tutor (ao vivo)"
 ],
 "E4": "Sim",
 "E5": "Sim: Universidade Federal do Recôncavo da Bahia (UFRB); Embrapa Agricultura Digital (ZARC e plataformas de dados); IBGE (uso da PAM e do LSPA); parceiros do Programa Nacional de ZARC.",
 "E5a": "Não sabe informar",
 "F1a": "Sim",
 "F1b": "Sim",
 "F2": "Estatísticas de fruticultura e mandioca a partir de fontes alternativas; sensoriamento remoto para culturas perenes e semiperenes; integração PAM/LSPA com dados de campo; dados agrometeorológicos e risco climático; padronização e APIs para dados agropecuários.",
 "F3": "Sim. O ZARC das culturas de banana, citros, abacaxi e mandioca integra séries climáticas, classes de solo (armazenamento de água) e fenologia em modelos de balanço hídrico, gerando risco por município e época de plantio, com uso formal em políticas públicas (Proagro, seguro rural e crédito). A base de estatísticas nacionais e internacionais de mandioca e frutas é outra experiência de consolidação e divulgação aberta.",
 "F4": "Sim",
 "F5": "Secretaria da Agricultura, Pecuária, Irrigação, Pesca e Aquicultura da Bahia (SEAGRI-BA); Superintendência de Estudos Econômicos e Sociais da Bahia (SEI); Bahiater; Agência Estadual de Defesa Agropecuária da Bahia (ADAB); Universidade Federal do Recôncavo da Bahia (UFRB).",
 "F6": "Sim",
 "F7": "Sim",
 "F8": "Sugere-se incluir pergunta específica sobre dados de pesquisa científica (repositórios de dados experimentais) como fonte alternativa para estatísticas agropecuárias."
}$json$::jsonb;
    v_id    uuid;
    v_antigo record;
begin
    if exists (select 1 from public.respostas_questionario where chave = 'embrapa-mandioca-fruticultura') then
        raise notice 'Resposta oficial já existe: mantida como está (ajustes preservados).';
        return;
    end if;

    -- Reaproveita a linha de exemplo criada pela versão anterior do script, guardando-a no histórico
    select * into v_antigo from public.respostas_questionario
     where nome_respondente = 'EXEMPLO – Embrapa Mandioca e Fruticultura'
     order by criado_em limit 1;

    if found then
        v_id := v_antigo.id;
        insert into public.historico_ajustes (resposta_id, nome_respondente, comentario, alteracoes, qtd_alteracoes, respostas_depois)
        values (v_id, 'Sistema', 'Cópia de segurança da versão de exemplo anterior, antes da carga da resposta oficial', '[]'::jsonb, 0, v_antigo.respostas);
        update public.respostas_questionario
           set chave = 'embrapa-mandioca-fruticultura', nome_respondente = 'Carga inicial', respostas = v_base,
               instituicao = v_base->>'A1', unidade = v_base->>'A2'
         where id = v_id;
    else
        insert into public.respostas_questionario (chave, nome_respondente, instituicao, unidade, respostas)
        values ('embrapa-mandioca-fruticultura', 'Carga inicial', v_base->>'A1', v_base->>'A2', v_base)
        returning id into v_id;
    end if;

    insert into public.historico_ajustes (resposta_id, nome_respondente, comentario, alteracoes, qtd_alteracoes, respostas_depois)
    values (v_id, 'Carga inicial', 'Resposta-base da Embrapa Mandioca e Fruticultura (8 produtos de dados) carregada para revisão da equipe', '[]'::jsonb, 0, v_base);
end;
$carga$;

update public.respostas_questionario
   set percentual = 98, secoes_preenchidas = array['inicio','A','A10','B','Bp','Bq','C','D','E','F']
 where chave = 'embrapa-mandioca-fruticultura' and percentual = 0;

-- 6) Visão de acompanhamento ---------------------------------------------
drop view if exists public.vw_resumo_respostas;
create or replace view public.vw_historico_ajustes with (security_invoker = true) as
select h.criado_em, h.nome_respondente, h.qtd_alteracoes, h.comentario,
       (select string_agg(a->>'codigo', ', ') from jsonb_array_elements(h.alteracoes) a) as perguntas
from public.historico_ajustes h
order by h.criado_em desc;
grant select on public.vw_historico_ajustes to anon, authenticated;

-- Opcional: apagar respostas de teste criadas pela versão anterior (ficam invisíveis à página).
-- delete from public.respostas_questionario where chave is null;

-- Para restaurar uma versão anterior (painel do Supabase):
-- update public.respostas_questionario r set respostas = h.respostas_depois
--   from public.historico_ajustes h where h.id = '<id do histórico>' and r.id = h.resposta_id;
