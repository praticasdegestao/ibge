/* =====================================================================
   App – questionários individuais (vários respondentes) + aba Respostas
   ===================================================================== */

// ---------- Configuração do Supabase (projeto "ibge") ----------
const SUPABASE_URL = "https://wpyqlxjtocydnbpupefm.supabase.co";
const SUPABASE_KEY = "sb_publishable_Skzrp47NpLRckg4Ayhjg2w_TIevDjBI";
const TABELA = "respostas_questionario";
const TABELA_HIST = "historico_ajustes";
const CHAVE_RASCUNHO = "ibge_cnpmf_rascunho_v3";
const NOMES_SISTEMA = ["Carga inicial", "Sistema"];

let db = null;
try {
  if (window.supabase && window.supabase.createClient) db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
} catch (e) { console.error(e); }

// ---------- Estado ----------
const estado = {
  idAtual: null,      // id da resposta em edição (null = questionário novo)
  donoAtual: "",      // nome gravado na resposta em edição
  base: {},           // versão salva da resposta em edição
  respostas: {},      // versão em edição
  registros: [],
  historico: [],
  selecionados: new Set(), vistos: new Set(),
  online: false
};

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o ?? {}));
const igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const TODAS = SECOES.flatMap(s => s.perguntas.map(p => ({ ...p, secao: s })));
const PERGUNTAS = TODAS.filter(p => p.type !== "divider");
const POR_ID = Object.fromEntries(TODAS.map(p => [p.id, p]));
const CURTO = { inicio: "Início", A: "A", A10: "A·Cont.", B: "B", Bp: "B·Prod.", Bq: "B·Prát.", C: "C", D: "D", E: "E", F: "F" };
const nomeDe = (r) => (r?.nome_respondente || "").trim() || "(sem nome)";

// ---------- Utilidades ----------
function vazio(v) {
  if (v == null) return true;
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === "object") return Object.keys(v).length === 0;
  return String(v).trim() === "";
}
function visivel(p, resp = estado.respostas) {
  if (!p.cond) return true;
  const pai = POR_ID[p.cond.q];
  if (pai && !visivel(pai, resp)) return false;
  return p.cond.in.includes(resp[p.cond.q]);
}
function pontuacao(p, resp) {
  if (p.type === "matrix") { const v = resp[p.id] || {}; return p.rows.filter(r => v[r]).length / p.rows.length; }
  return vazio(resp[p.id]) ? 0 : 1;
}
function progresso(resp, secaoId = null) {
  let feito = 0, total = 0;
  PERGUNTAS.forEach(p => {
    if (secaoId && p.secao.id !== secaoId) return;
    if (!visivel(p, resp)) return;
    feito += pontuacao(p, resp); total += 1;
  });
  return total ? Math.round((feito / total) * 100) : 0;
}
const respondidas = (resp, secaoId = null) => PERGUNTAS.filter(p => (!secaoId || p.secao.id === secaoId) && !vazio(resp[p.id]));
function formatar(p, resp) {
  const v = resp[p.id];
  if (vazio(v)) return "";
  const outro = resp[p.id + "__outro"];
  if (p.type === "checkbox") return v.map(x => x === "Outro" && outro ? `Outro: ${outro}` : x).join("; ");
  if (p.type === "radio") return v === "Outro" && outro ? `Outro: ${outro}` : v;
  if (p.type === "matrix") return p.rows.filter(r => v[r]).map(r => `${r}: ${v[r]}`).join("\n");
  return String(v);
}
function chavesAlteradas(de = estado.base, para = estado.respostas) {
  return [...new Set([...Object.keys(de), ...Object.keys(para)])].filter(k => !igual(de[k], para[k]));
}
function perguntasAlteradas(de = estado.base, para = estado.respostas) {
  const ids = new Set(chavesAlteradas(de, para).map(k => k.replace(/__outro$/, "")));
  return PERGUNTAS.filter(p => ids.has(p.id));
}
function descreverAlteracoes(de, para) {
  return perguntasAlteradas(de, para).map(p => {
    let antes, depois;
    if (p.type === "matrix") {
      const a = de[p.id] || {}, b = para[p.id] || {};
      const linhas = p.rows.filter(r => (a[r] || "") !== (b[r] || ""));
      antes = linhas.map(r => `${r}: ${a[r] || "—"}`).join("\n");
      depois = linhas.map(r => `${r}: ${b[r] || "—"}`).join("\n");
    } else { antes = formatar(p, de); depois = formatar(p, para); }
    return { id: p.id, codigo: p.code, pergunta: p.label, secao: p.secao.titulo, antes, depois };
  });
}
function aplicarPatch(resp, patch) {
  const novo = clone(resp);
  Object.entries(patch || {}).forEach(([k, v]) => { if (v === null || vazio(v)) delete novo[k]; else novo[k] = v; });
  return novo;
}
function patchAtual() {
  const patch = {};
  chavesAlteradas().forEach(k => patch[k] = k in estado.respostas ? estado.respostas[k] : null);
  return patch;
}
function dataBR(d) { return d ? new Date(d).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "–"; }

// ---------- Menu ----------
function renderMenu() {
  const menu = $("#menu");
  menu.innerHTML = "";
  [...SECOES, { id: "resultados", titulo: "Questionários respondidos", icone: "📋", cor: "#f472b6" }].forEach(s => {
    const b = document.createElement("button");
    b.dataset.secao = s.id;
    b.style.setProperty("--c", s.cor);
    b.innerHTML = s.id !== "resultados"
      ? `<span class="rotulo">${s.icone} ${esc(s.titulo)} <span class="num" data-num="${s.id}"></span><span class="ponto-alt" data-alt="${s.id}" hidden>●</span></span><span class="mini"><i data-mini="${s.id}"></i></span>`
      : `<span class="rotulo">${s.icone} ${esc(s.titulo)} <span class="badge-resp" id="num-resultados"></span></span><span class="sub-resp">ver quem respondeu</span>`;
    b.addEventListener("click", () => irPara(s.id));
    menu.appendChild(b);
  });
}
function irPara(id) {
  $$("#menu button").forEach(b => b.classList.toggle("ativo", b.dataset.secao === id));
  $$(".secao").forEach(s => s.hidden = s.dataset.secao !== id);
  window.scrollTo(0, 0);
  if (id === "resultados") carregarResultados();
  try { history.replaceState(null, "", "#" + id); } catch (e) { /* ignora */ }
}

// ---------- Formulário ----------
function renderSecoes() {
  const raiz = $("#secoes");
  raiz.innerHTML = "";
  SECOES.forEach((s, i) => {
    const sec = document.createElement("section");
    sec.className = "secao"; sec.dataset.secao = s.id; sec.hidden = true;
    sec.style.setProperty("--accent", s.cor);
    sec.innerHTML = `<div class="secao-cabecalho"><div class="secao-icone">${s.icone}</div>
      <div><h2>${esc(s.titulo)}</h2><p>${esc(s.descricao)}</p></div></div>`;
    s.perguntas.forEach(p => sec.appendChild(renderPergunta(p)));
    const ant = SECOES[i - 1], prox = SECOES[i + 1];
    const nav = document.createElement("div");
    nav.className = "navegacao";
    nav.innerHTML = `<button class="btn" ${ant ? "" : "disabled"} data-ir="${ant ? ant.id : ""}">← ${ant ? esc(ant.titulo) : ""}</button>
                     ${prox ? `<button class="btn" data-ir="${prox.id}">${esc(prox.titulo)} →</button>` : `<button class="btn btn-fim" data-salvar="1">💾 Salvar minha resposta</button>`}`;
    nav.addEventListener("click", e => {
      const b = e.target.closest("[data-ir]"); if (b && b.dataset.ir) irPara(b.dataset.ir);
      if (e.target.closest("[data-salvar]")) salvar();
    });
    sec.appendChild(nav);
    raiz.appendChild(sec);
  });
}

function renderPergunta(p) {
  if (p.type === "divider") {
    const d = document.createElement("div");
    d.className = "divisor"; d.dataset.qid = p.id; d.textContent = p.label;
    return d;
  }
  const el = document.createElement("div");
  el.className = "pergunta";
  el.dataset.qid = p.id;
  const pai = p.cond ? (POR_ID[p.cond.q]?.code || p.cond.q) : "";
  el.innerHTML = `
    <div class="cab">
      ${p.code ? `<span class="codigo">${esc(p.code)}</span>` : ""}
      <div class="titulo">${esc(p.label)}${p.req ? `<span class="estrela" title="Obrigatória no formulário oficial (aqui é opcional)">★</span>` : ""}${p.cond ? `<span class="cond-tag">condicional · ${esc(pai)}</span>` : ""}<span class="alt-tag" hidden>não salva</span></div>
    </div>
    ${p.help ? `<p class="ajuda">${esc(p.help)}</p>` : ""}
    <div class="campo"></div>`;
  const campo = $(".campo", el);

  if (["text", "email"].includes(p.type)) {
    campo.innerHTML = `<input type="${p.type}" name="${p.id}" placeholder="${esc(p.placeholder || "Digite a resposta")}">`;
    $("input", campo).addEventListener("input", e => definir(p.id, e.target.value));
  } else if (p.type === "textarea") {
    campo.innerHTML = `<textarea name="${p.id}" placeholder="Digite a resposta"></textarea>`;
    $("textarea", campo).addEventListener("input", e => definir(p.id, e.target.value));
  } else if (p.type === "radio" || p.type === "checkbox") {
    const opts = [...p.options, ...(p.other ? ["Outro"] : [])];
    const classe = p.grid ? "grade" : p.inline ? "inline" : p.cols === 2 ? "duas" : "";
    campo.innerHTML = `<div class="opcoes ${classe}">${opts.map(o => `
        <label class="opcao"><input type="${p.type}" name="${p.id}" value="${esc(o)}"><span>${esc(o)}</span></label>`).join("")}</div>
      ${p.other ? `<div class="outro-texto" hidden><input type="text" name="${p.id}__outro" placeholder="Especifique (Outro)"></div>` : ""}
      ${p.type === "radio" ? `<button type="button" class="limpar">limpar seleção</button>` : ""}`;
    $$(`input[name="${p.id}"]`, campo).forEach(inp => inp.addEventListener("change", () => {
      if (p.type === "radio") return definir(p.id, inp.value);
      let marcados = $$(`input[name="${p.id}"]:checked`, campo).map(i => i.value);
      if (p.max && marcados.length > p.max) { inp.checked = false; marcados = marcados.filter(x => x !== inp.value); toast(`Marque no máximo ${p.max} opções em ${p.code}.`, "erro"); }
      definir(p.id, marcados);
    }));
    if (p.other) $(`input[name="${p.id}__outro"]`, campo).addEventListener("input", e => definir(p.id + "__outro", e.target.value));
    const limpar = $(".limpar", campo);
    if (limpar) limpar.addEventListener("click", () => definir(p.id, "", true));
  } else if (p.type === "matrix") {
    campo.innerHTML = `<div class="matriz-wrap"><table class="matriz">
      <thead><tr><th></th>${p.cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead>
      <tbody>${p.rows.map((r, i) => `<tr><td>${esc(r)}</td>${p.cols.map(c =>
        `<td><input type="radio" name="${p.id}__${i}" value="${esc(c)}" title="${esc(c)}"></td>`).join("")}</tr>`).join("")}</tbody>
    </table></div><button type="button" class="limpar">limpar matriz</button><div class="aviso" hidden></div>`;
    $$("input", campo).forEach(inp => inp.addEventListener("change", () => {
      const i = +inp.name.split("__")[1];
      definir(p.id, { ...(estado.respostas[p.id] || {}), [p.rows[i]]: inp.value });
    }));
    $(".limpar", campo).addEventListener("click", () => definir(p.id, {}, true));
  }
  return el;
}

function definir(id, valor, repintar = false) {
  if (vazio(valor)) delete estado.respostas[id]; else estado.respostas[id] = valor;
  if (repintar) preencherCampos(); else atualizarUI();
  salvarRascunho();
}

function preencherCampos() {
  const r = estado.respostas;
  PERGUNTAS.forEach(p => {
    const el = $(`[data-qid="${p.id}"]`);
    if (!el) return;
    if (["text", "email", "textarea"].includes(p.type)) $(`[name="${p.id}"]`, el).value = r[p.id] || "";
    else if (p.type === "radio" || p.type === "checkbox") {
      const v = r[p.id];
      $$(`input[name="${p.id}"]`, el).forEach(i => { i.checked = Array.isArray(v) ? v.includes(i.value) : v === i.value; });
      const o = $(`input[name="${p.id}__outro"]`, el);
      if (o) o.value = r[p.id + "__outro"] || "";
    } else if (p.type === "matrix") {
      const v = r[p.id] || {};
      p.rows.forEach((row, i) => $$(`input[name="${p.id}__${i}"]`, el).forEach(inp => inp.checked = v[row] === inp.value));
    }
  });
  atualizarUI();
}

function atualizarUI() {
  const r = estado.respostas;
  const alteradas = new Set(perguntasAlteradas().map(p => p.id));
  TODAS.forEach(p => {
    const el = $(`[data-qid="${p.id}"]`);
    if (!el) return;
    el.hidden = !visivel(p);
    if (p.type === "divider") return;
    el.classList.toggle("respondida", pontuacao(p, r) >= 1);
    const alt = alteradas.has(p.id) && !!estado.idAtual;
    el.classList.toggle("alterada", alt);
    $(".alt-tag", el).hidden = !alt;
    $$(".opcao", el).forEach(l => l.classList.toggle("marcada", $("input", l).checked));
    if (p.other) {
      const v = r[p.id];
      $(".outro-texto", el).hidden = !(Array.isArray(v) ? v.includes("Outro") : v === "Outro");
    }
    if (p.max) {
      const n = (r[p.id] || []).length;
      $$(`input[name="${p.id}"]`, el).forEach(i => { const b = n >= p.max && !i.checked; i.disabled = b; i.closest(".opcao").classList.toggle("desabilitada", b); });
    }
    if (p.type === "matrix") {
      const v = r[p.id] || {};
      $$("tbody tr", el).forEach((tr, i) => tr.classList.toggle("ok", !!v[p.rows[i]]));
      if (p.maxCol) {
        const n = Object.values(v).filter(x => x === p.maxCol.col).length;
        const av = $(".aviso", el);
        av.hidden = n <= p.maxCol.max;
        av.textContent = `Atenção: ${n} competências com prioridade “${p.maxCol.col}”. O manual permite no máximo ${p.maxCol.max}.`;
      }
    }
  });
  const pct = progresso(r);
  $("#progresso-barra").style.width = pct + "%";
  $("#progresso-texto").textContent = pct + "%";
  SECOES.forEach(s => {
    const ps = progresso(r, s.id);
    const mini = $(`[data-mini="${s.id}"]`); if (mini) mini.style.width = ps + "%";
    const num = $(`[data-num="${s.id}"]`); if (num) num.textContent = ps + "%";
    const ponto = $(`[data-alt="${s.id}"]`);
    if (ponto) ponto.hidden = !(estado.idAtual && s.perguntas.some(p => alteradas.has(p.id)));
  });
  const modo = $("#modo-edicao");
  const n = alteradas.size;
  if (estado.idAtual) {
    modo.textContent = `Editando: ${estado.donoAtual || "(sem nome)"}${n ? ` · ${n} alteração(ões) não salva(s)` : " · salvo"}`;
    modo.classList.add("editando");
  } else {
    modo.textContent = n ? "Novo questionário · não salvo" : "Novo questionário";
    modo.classList.remove("editando");
  }
}

// ---------- Rascunho local ----------
function salvarRascunho() {
  try {
    localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify({
      idAtual: estado.idAtual, nome: $("#nome-respondente").value, patch: patchAtual()
    }));
  } catch (e) { /* ignora */ }
}
function lerRascunho() { try { return JSON.parse(localStorage.getItem(CHAVE_RASCUNHO) || "null"); } catch (e) { return null; } }

// ---------- Banco ----------
async function buscarRegistro(id) {
  const { data, error } = await db.from(TABELA).select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

async function iniciar() {
  const s = $("#status-db");
  if (!db) {
    s.textContent = "● sem conexão"; s.className = "status-db erro";
    avisoBanco("Biblioteca do Supabase não carregada. Verifique a internet: você pode preencher, mas só poderá salvar com conexão.");
  } else {
    const { data, error } = await db.from(TABELA).select("id, chave");
    if (error) {
      s.textContent = "● banco com erro"; s.className = "status-db erro"; s.title = error.message;
      avisoBanco(`Erro ao acessar o banco: ${error.message}`);
    } else {
      estado.online = true;
      atualizarStatus(data.length);
      if (data.some(r => r.chave === "embrapa-mandioca-fruticultura")) {
        avisoBanco("O banco ainda está na versão anterior (resposta única). Execute o script <b>criar_banco_ibge.sql</b> atualizado no SQL Editor do Supabase para liberar novos questionários.", true);
      }
    }
  }
  const rasc = lerRascunho();
  if (rasc) {
    $("#nome-respondente").value = rasc.nome || "";
    if (rasc.idAtual && estado.online) {
      try {
        const reg = await buscarRegistro(rasc.idAtual);
        if (reg) { estado.idAtual = reg.id; estado.donoAtual = nomeDe(reg); estado.base = clone(reg.respostas); }
      } catch (e) { console.error(e); }
    }
    estado.respostas = aplicarPatch(estado.base, rasc.patch);
  }
  preencherCampos();
  if (perguntasAlteradas().length) toast("Seu preenchimento não salvo foi restaurado deste navegador.", "ok");
}
function avisoBanco(html, isHtml = false) {
  const av = $("#aviso-banco");
  av.hidden = false;
  av.innerHTML = "⚠️ " + (isHtml ? html : esc(html));
}
function atualizarStatus(n) {
  const s = $("#status-db");
  s.textContent = `● banco conectado · ${n} questionário(s)`; s.className = "status-db ok";
  $("#num-resultados").textContent = n ? String(n) : "";
}

async function salvar() {
  if (!estado.online) return toast("Sem acesso ao banco: não foi possível salvar. Seu preenchimento continua guardado neste navegador.", "erro");
  const nome = $("#nome-respondente").value.trim();
  if (!nome && !confirm("O nome do respondente está em branco. Salvar mesmo assim?")) return;
  if (estado.idAtual && !perguntasAlteradas().length && nome === estado.donoAtual) return toast("Nada novo para salvar.");
  if (!estado.idAtual && !Object.keys(estado.respostas).length && !confirm("O questionário está em branco. Salvar mesmo assim?")) return;
  if (estado.idAtual && nome && estado.donoAtual && nome !== estado.donoAtual && estado.donoAtual !== "(sem nome)" &&
      !confirm(`Esta é a resposta de ${estado.donoAtual}. Gravar suas alterações nela e mudar o nome para “${nome}”?\n\nPara criar a sua própria resposta a partir desta, cancele e use “Novo questionário”.`)) return;

  const btn = $("#btn-salvar");
  btn.disabled = true; btn.textContent = "Salvando…";
  try {
    const patch = patchAtual();
    let anterior = {}, novo, reg;
    if (estado.idAtual) {
      const atual = await buscarRegistro(estado.idAtual);
      if (!atual) throw new Error("A resposta que você estava editando não existe mais no banco.");
      const conflitos = Object.keys(patch).filter(k => !igual(atual.respostas[k], estado.base[k]));
      if (conflitos.length) {
        const cods = [...new Set(conflitos.map(k => POR_ID[k.replace(/__outro$/, "")]?.code || k))].join(", ");
        if (!confirm(`Outra pessoa alterou ${cods} nesta resposta depois que você a abriu. Sua versão vai substituir essas perguntas. Continuar?`)) return;
      }
      anterior = atual.respostas || {};
      novo = aplicarPatch(anterior, patch);
    } else {
      novo = clone(estado.respostas);
    }
    const linha = {
      nome_respondente: nome || null,
      instituicao: novo.A1 || null, unidade: novo.A2 || null,
      respostas: novo, percentual: progresso(novo),
      secoes_preenchidas: SECOES.filter(s => progresso(novo, s.id) > 0).map(s => s.id)
    };
    const res = estado.idAtual
      ? await db.from(TABELA).update(linha).eq("id", estado.idAtual).select().single()
      : await db.from(TABELA).insert(linha).select().single();
    if (res.error) throw res.error;
    reg = res.data;

    const alteracoes = descreverAlteracoes(anterior, novo);
    const hist = await db.from(TABELA_HIST).insert({
      resposta_id: reg.id, nome_respondente: nome || null,
      comentario: estado.idAtual ? "Atualização da resposta" : "Primeiro envio",
      alteracoes, qtd_alteracoes: alteracoes.length, respostas_depois: novo
    });
    if (hist.error) console.warn("Histórico não gravado:", hist.error.message);

    const primeiro = !estado.idAtual;
    estado.idAtual = reg.id; estado.donoAtual = nomeDe(reg);
    estado.base = clone(novo); estado.respostas = clone(novo);
    salvarRascunho(); preencherCampos();
    toast(primeiro ? `Questionário de ${estado.donoAtual} salvo ✔ Ele já aparece em “Questionários respondidos”.` : "Alterações salvas ✔", "ok");
    const { count } = await db.from(TABELA).select("id", { count: "exact", head: true });
    if (count != null) atualizarStatus(count);
  } catch (e) {
    console.error(e);
    toast("Erro ao salvar: " + (e.message || e), "erro");
  } finally {
    btn.disabled = false; btn.textContent = "💾 Salvar minha resposta";
  }
}

function novoQuestionario() {
  if (perguntasAlteradas().length && !confirm("Há alterações não salvas. Descartá-las e começar um questionário em branco?")) return;
  estado.idAtual = null; estado.donoAtual = ""; estado.base = {}; estado.respostas = {};
  $("#nome-respondente").value = "";
  preencherCampos(); salvarRascunho();
  irPara(SECOES[0].id);
  $("#nome-respondente").focus();
}

function editarRegistro(id) {
  const r = estado.registros.find(x => x.id === id);
  if (!r) return;
  if (perguntasAlteradas().length && estado.idAtual !== id && !confirm("Há alterações não salvas no formulário. Descartá-las e abrir esta resposta?")) return;
  estado.idAtual = r.id; estado.donoAtual = nomeDe(r);
  estado.base = clone(r.respostas); estado.respostas = clone(r.respostas);
  $("#nome-respondente").value = r.nome_respondente || "";
  preencherCampos(); salvarRascunho(); fecharModal();
  irPara(SECOES[1].id);
  toast(`Editando a resposta de ${estado.donoAtual}`, "ok");
}

// ---------- Aba Respostas ----------
async function carregarResultados() {
  if (!estado.online) { renderResultados(); return; }
  const [r1, r2] = await Promise.all([
    db.from(TABELA).select("*").order("atualizado_em", { ascending: false }),
    db.from(TABELA_HIST).select("*").order("criado_em", { ascending: false })
  ]);
  if (r1.error) return toast("Erro ao carregar respostas: " + r1.error.message, "erro");
  estado.registros = r1.data || [];
  estado.historico = r2.error ? [] : (r2.data || []);
  estado.registros.forEach(r => { if (!estado.vistos.has(r.id)) { estado.vistos.add(r.id); estado.selecionados.add(r.id); } });
  atualizarStatus(estado.registros.length);
  renderResultados();
}

function renderResultados() {
  const regs = estado.registros;
  const total = PERGUNTAS.length;
  const cobertas = PERGUNTAS.filter(p => regs.some(r => !vazio((r.respostas || {})[p.id]))).length;
  const media = regs.length ? Math.round(regs.reduce((a, r) => a + progresso(r.respostas || {}), 0) / regs.length) : 0;
  $("#kpis").innerHTML = [
    ["Questionários respondidos", regs.length, "#6366f1"],
    ["Preenchimento médio", media + "%", "#22c55e"],
    ["Perguntas com ao menos 1 resposta", `${cobertas} de ${total}`, "#0ea5e9"],
    ["Perguntas com divergência", contarDivergencias(regs), "#ef4444"],
    ["Última atualização", regs[0] ? `${nomeDe(regs[0])} · ${dataBR(regs[0].atualizado_em)}` : "–", "#f59e0b"]
  ].map(([r, v, c]) => `<div class="kpi" style="--k:${c}"><div class="v">${esc(v)}</div><div class="r">${esc(r)}</div></div>`).join("");
  renderResumo(); renderCobertura(); prepararComparativo(); prepararHistorico();
}

function corPct(p) {
  if (p === 0) return "#f1f5f9";
  const h = Math.round(25 + (p / 100) * 115); // laranja → verde
  return `hsl(${h} 75% ${92 - p * 0.32}%)`;
}
function renderResumo() {
  const regs = estado.registros;
  const t = $("#tabela-resumo");
  $("#resumo-vazio").hidden = regs.length > 0;
  if (!regs.length) { t.innerHTML = ""; return; }
  t.innerHTML = `<thead><tr><th>Respondente</th>${SECOES.map(s => `<th class="c" title="${esc(s.titulo)}">${s.icone}<br>${esc(CURTO[s.id] || s.id)}</th>`).join("")}
      <th class="c">Total</th><th class="c">Respondidas</th><th>Atualizado</th><th></th></tr></thead>
    <tbody>${regs.map(r => {
      const resp = r.respostas || {};
      const tot = progresso(resp);
      return `<tr>
        <td><button class="link-nome" data-ver="${r.id}">${esc(nomeDe(r))}</button>${r.id === estado.idAtual ? ' <span class="tag tag-unico">em edição</span>' : ""}
            ${resp.A2 || resp.A1 ? `<small class="sub" title="${esc(resp.A2 || resp.A1)}">${esc(resp.A2 || resp.A1)}</small>` : ""}</td>
        ${SECOES.map(s => {
          const pct = progresso(resp, s.id);
          const cods = respondidas(resp, s.id).map(p => p.code);
          return `<td class="c celula" style="background:${corPct(pct)}" title="${esc(s.titulo)}: ${cods.length ? esc(cods.join(", ")) : "nenhuma resposta"}">${pct}%</td>`;
        }).join("")}
        <td class="c"><div class="barra-pct"><span class="t"><i style="width:${tot}%"></i></span>${tot}%</div></td>
        <td class="c"><b>${respondidas(resp).length}</b>/${PERGUNTAS.length}</td>
        <td class="data">${dataBR(r.atualizado_em).replace(", ", "<br>")}</td>
        <td class="acoes"><button class="btn btn-sec btn-mini" data-ver="${r.id}" title="Ver resposta completa">👁</button>
            <button class="btn btn-sec btn-mini" data-editar="${r.id}" title="Editar esta resposta">✏️</button></td></tr>`;
    }).join("")}</tbody>`;
}

function renderCobertura() {
  const regs = estado.registros;
  const n = regs.length;
  $("#cobertura").innerHTML = !n ? `<p class="vazio">Nenhum questionário salvo ainda.</p>` : SECOES.map(s => {
    const ps = s.perguntas.filter(p => p.type !== "divider");
    return `<div class="cob-secao"><h4 style="color:${s.cor}">${s.icone} ${esc(s.titulo)}</h4><div class="chips">${ps.map(p => {
      const quem = regs.filter(r => !vazio((r.respostas || {})[p.id])).map(nomeDe);
      const pct = Math.round(quem.length / n * 100);
      return `<span class="chip" style="background:${corPct(pct)}" title="${esc(p.code)} – ${esc(p.label)}\n${quem.length ? "Responderam: " + esc(quem.join(", ")) : "Ninguém respondeu"}">${esc(p.code)} <b>${quem.length}</b></span>`;
    }).join("")}</div></div>`;
  }).join("");
}

function verRegistro(id) {
  const r = estado.registros.find(x => x.id === id);
  if (!r) return;
  const resp = r.respostas || {};
  const corpo = `<div class="ficha">
      <span>📅 Atualizado em ${dataBR(r.atualizado_em)}</span>
      <span>✅ ${respondidas(resp).length} de ${PERGUNTAS.length} perguntas respondidas · ${progresso(resp)}%</span>
    </div>` + (SECOES.map(s => {
    const itens = s.perguntas.filter(p => p.type !== "divider" && visivel(p, resp) && !vazio(resp[p.id]));
    if (!itens.length) return `<h4 style="background:${s.cor}">${s.icone} ${esc(s.titulo)} · 0%</h4><p class="nulo" style="padding:4px 8px">Nenhuma resposta nesta seção.</p>`;
    return `<h4 style="background:${s.cor}">${s.icone} ${esc(s.titulo)} · ${progresso(resp, s.id)}%</h4><dl>${itens.map(p =>
      `<dt><b>${esc(p.code)}</b> ${esc(p.label)}</dt><dd>${esc(formatar(p, resp))}</dd>`).join("")}</dl>`;
  }).join(""));
  abrirModal(`Resposta de ${nomeDe(r)}`, corpo,
    `<button class="btn btn-sec" id="m-csv">⬇ CSV desta resposta</button><button class="btn btn-pri" id="m-editar">✏️ Editar esta resposta</button>`);
  $("#m-editar").onclick = () => editarRegistro(id);
  $("#m-csv").onclick = () => exportarCSV([r]);
}

// Comparativo
function linhasComparativo() {
  const linhas = [];
  PERGUNTAS.forEach(p => {
    if (p.type === "matrix") p.rows.forEach(r => linhas.push({ p, rotulo: r, valor: resp => (resp[p.id] || {})[r] || "" }));
    else linhas.push({ p, rotulo: p.label, valor: resp => formatar(p, resp) });
  });
  return linhas;
}
function situacao(vals) {
  const pre = vals.filter(v => v !== "");
  if (!pre.length) return "";
  if (pre.length === 1) return "unico";
  return new Set(pre.map(v => v.trim().toLowerCase())).size === 1 ? "ok" : "div";
}
function contarDivergencias(regs) {
  if (regs.length < 2) return 0;
  const ids = new Set();
  linhasComparativo().forEach(l => { if (situacao(regs.map(r => l.valor(r.respostas || {}))) === "div") ids.add(l.p.id); });
  return ids.size;
}
function prepararComparativo() {
  const sel = $("#filtro-secao-comp");
  if (!sel.options.length) sel.innerHTML = `<option value="">Todas</option>` + SECOES.map(s => `<option value="${s.id}">${esc(s.titulo)}</option>`).join("");
  $("#escolha-respondentes").innerHTML = estado.registros.map(r =>
    `<label><input type="checkbox" data-resp="${r.id}" ${estado.selecionados.has(r.id) ? "checked" : ""}> ${esc(nomeDe(r))}</label>`).join("");
  renderComparativo();
}
function renderComparativo() {
  const regs = estado.registros.filter(r => estado.selecionados.has(r.id));
  const fSec = $("#filtro-secao-comp").value, soDiv = $("#filtro-divergentes").checked;
  const t = $("#tabela-comparativo");
  if (!regs.length) { t.innerHTML = `<tr><td class="vazio">Selecione ao menos um respondente.</td></tr>`; return; }
  let html = `<thead><tr><th>Pergunta</th>${regs.map(r => `<th>${esc(nomeDe(r))}</th>`).join("")}</tr></thead><tbody>`;
  let ant = null, linhas = 0;
  linhasComparativo().forEach(l => {
    if (fSec && l.p.secao.id !== fSec) return;
    const vals = regs.map(r => l.valor(r.respostas || {}));
    const sit = situacao(vals);
    if (!sit || (soDiv && sit !== "div")) return;
    if (l.p.secao.id !== ant) { ant = l.p.secao.id; html += `<tr class="secao-linha"><td colspan="${regs.length + 1}" style="background:${l.p.secao.cor}">${l.p.secao.icone} ${esc(l.p.secao.titulo)}</td></tr>`; }
    linhas++;
    html += `<tr class="${sit}"><td class="q"><span class="c">${esc(l.p.code)}</span>${esc(l.rotulo)}</td>${vals.map(v =>
      `<td>${v ? esc(v).replace(/\n/g, "<br>") : '<span class="nulo">—</span>'}</td>`).join("")}</tr>`;
  });
  t.innerHTML = html + "</tbody>" + (linhas ? "" : `<tr><td class="vazio" colspan="${regs.length + 1}">Nada a exibir com os filtros atuais.</td></tr>`);
}

// Histórico
function prepararHistorico() {
  const sel = $("#filtro-pessoa"), atual = sel.value;
  const nomes = [...new Set(estado.historico.map(h => h.nome_respondente || "(sem nome)"))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  sel.innerHTML = `<option value="">Todos</option>` + nomes.map(n => `<option ${n === atual ? "selected" : ""}>${esc(n)}</option>`).join("");
  renderHistorico();
}
function renderHistorico() {
  const pessoa = $("#filtro-pessoa").value;
  const cod = $("#filtro-codigo").value.trim().toLowerCase().replace(/\s+/g, "");
  const de = $("#filtro-de").value, ate = $("#filtro-ate").value, semSis = $("#filtro-sistema").checked;
  const dono = Object.fromEntries(estado.registros.map(r => [r.id, nomeDe(r)]));
  const lista = estado.historico.filter(h => {
    const nome = h.nome_respondente || "(sem nome)";
    const dia = new Date(h.criado_em).toLocaleDateString("sv-SE");
    if (pessoa && nome !== pessoa) return false;
    if (semSis && NOMES_SISTEMA.includes(nome)) return false;
    if (de && dia < de) return false;
    if (ate && dia > ate) return false;
    if (cod && !cod.split(",").some(c => c && (h.alteracoes || []).some(a => String(a.codigo).toLowerCase().startsWith(c)))) return false;
    return true;
  });
  $("#tabela-historico tbody").innerHTML = lista.map(h => `<tr>
      <td>${dataBR(h.criado_em)}</td>
      <td class="nome">${esc(h.nome_respondente || "(sem nome)")}</td>
      <td>${esc(dono[h.resposta_id] || "—")}</td>
      <td>${h.qtd_alteracoes ?? (h.alteracoes || []).length} · <small>${esc((h.alteracoes || []).slice(0, 8).map(a => a.codigo).join(", "))}${(h.alteracoes || []).length > 8 ? "…" : ""}</small></td>
      <td>${esc(h.comentario || "")}</td>
      <td class="acoes"><button class="btn btn-sec btn-mini" data-hist="${h.id}">👁 Detalhes</button></td></tr>`).join("");
  $("#hist-vazio").hidden = lista.length > 0;
}
function verHistorico(id) {
  const h = estado.historico.find(x => x.id === id);
  if (!h) return;
  const lista = h.alteracoes || [];
  abrirModal(`${h.nome_respondente || "(sem nome)"} · ${dataBR(h.criado_em)}`,
    `${h.comentario ? `<p class="comentario">💬 ${esc(h.comentario)}</p>` : ""}` + (lista.length ? `<div class="tabela-wrap"><table class="tabela diff">
      <thead><tr><th>Pergunta</th><th>Antes</th><th>Depois</th></tr></thead><tbody>
      ${lista.map(a => `<tr><td><span class="codigo-mini">${esc(a.codigo)}</span>${esc(a.pergunta)}</td>
        <td class="antes">${esc(a.antes || "—").replace(/\n/g, "<br>")}</td><td class="depois">${esc(a.depois || "—").replace(/\n/g, "<br>")}</td></tr>`).join("")}
      </tbody></table></div>` : `<p class="vazio">Registro sem alterações detalhadas.</p>`));
}

// ---------- Exportação ----------
function exportarCSV(regs = estado.registros) {
  if (!regs.length) return toast("Não há respostas para exportar.", "erro");
  const linhas = linhasComparativo();
  const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const cab = ["respondente", "atualizado_em", "percentual", ...linhas.map(l => l.p.type === "matrix" ? `${l.p.code} | ${l.rotulo}` : `${l.p.code} | ${l.p.label}`)];
  const corpo = regs.map(r => [nomeDe(r), dataBR(r.atualizado_em), progresso(r.respostas || {}), ...linhas.map(l => l.valor(r.respostas || {}))].map(q).join(";"));
  const blob = new Blob(["﻿" + [cab.map(q).join(";"), ...corpo].join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = regs.length === 1 ? `resposta_${nomeDe(regs[0]).replace(/\W+/g, "_")}.csv` : `respostas_questionario_ibge_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- Modal e toast ----------
function abrirModal(titulo, corpo, rodape = null) {
  $("#modal-titulo").textContent = titulo;
  $("#modal-corpo").innerHTML = corpo;
  const r = $("#modal-rodape"); r.hidden = !rodape; r.innerHTML = rodape || "";
  $("#modal").hidden = false;
}
function fecharModal() { $("#modal").hidden = true; }
let tTimer;
function toast(msg, tipo = "") {
  const t = $("#toast");
  t.textContent = msg; t.className = "toast on " + tipo;
  clearTimeout(tTimer); tTimer = setTimeout(() => t.className = "toast", 4000);
}

// ---------- Eventos ----------
function ligarEventos() {
  $("#btn-salvar").addEventListener("click", salvar);
  $("#btn-novo").addEventListener("click", novoQuestionario);
  $("#nome-respondente").addEventListener("input", () => { salvarRascunho(); });
  $("#btn-atualizar").addEventListener("click", carregarResultados);
  $("#btn-csv").addEventListener("click", () => exportarCSV());
  $$(".sub-aba").forEach(b => b.addEventListener("click", () => {
    $$(".sub-aba").forEach(x => x.classList.toggle("ativa", x === b));
    ["resumo", "cobertura", "comparativo", "historico"].forEach(k => $(`#sub-${k}`).hidden = b.dataset.sub !== k);
  }));
  $("#tabela-resumo").addEventListener("click", e => {
    const v = e.target.closest("[data-ver]"), ed = e.target.closest("[data-editar]");
    if (v) verRegistro(v.dataset.ver);
    if (ed) editarRegistro(ed.dataset.editar);
  });
  $("#filtro-secao-comp").addEventListener("change", renderComparativo);
  $("#filtro-divergentes").addEventListener("change", renderComparativo);
  $("#escolha-respondentes").addEventListener("change", e => {
    const id = e.target.dataset.resp; if (!id) return;
    e.target.checked ? estado.selecionados.add(id) : estado.selecionados.delete(id);
    renderComparativo();
  });
  ["#filtro-pessoa", "#filtro-codigo", "#filtro-de", "#filtro-ate", "#filtro-sistema"].forEach(id =>
    $(id).addEventListener(id === "#filtro-codigo" ? "input" : "change", renderHistorico));
  $("#tabela-historico").addEventListener("click", e => { const b = e.target.closest("[data-hist]"); if (b) verHistorico(b.dataset.hist); });
  $("#modal-fechar").addEventListener("click", fecharModal);
  $("#modal").addEventListener("click", e => { if (e.target.id === "modal") fecharModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") fecharModal(); });
  window.addEventListener("beforeunload", e => { if (perguntasAlteradas().length && estado.idAtual) { e.preventDefault(); e.returnValue = ""; } });
}

// ---------- Inicialização ----------
renderMenu();
renderSecoes();
ligarEventos();
const inicial = location.hash.slice(1);
iniciar().finally(() => irPara([...SECOES.map(s => s.id), "resultados"].includes(inicial) ? inicial : SECOES[0].id));
