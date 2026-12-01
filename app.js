/* =====================================================================
   App – resposta única da Embrapa Mandioca e Fruticultura
   Edição → revisão das alterações → confirmação (com nome) → histórico
   ===================================================================== */

// ---------- Configuração do Supabase (projeto "ibge") ----------
const SUPABASE_URL = "https://wpyqlxjtocydnbpupefm.supabase.co";
const SUPABASE_KEY = "sb_publishable_Skzrp47NpLRckg4Ayhjg2w_TIevDjBI";
const TABELA = "respostas_questionario";
const TABELA_HIST = "historico_ajustes";
const CHAVE_OFICIAL = "embrapa-mandioca-fruticultura";
const CHAVE_RASCUNHO = "ibge_cnpmf_rascunho_v2";

let db = null;
try {
  if (window.supabase && window.supabase.createClient) db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
} catch (e) { console.error(e); }

// ---------- Estado ----------
const estado = {
  registro: null,     // linha oficial no banco
  base: {},           // respostas confirmadas (versão do banco)
  respostas: {},      // respostas em edição
  historico: [],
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

// ---------- Utilidades de resposta ----------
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
  if (p.type === "matrix") {
    const v = resp[p.id] || {};
    return p.rows.filter(r => v[r]).length / p.rows.length;
  }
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
function formatar(p, resp) {
  const v = resp[p.id];
  if (vazio(v)) return "";
  const outro = resp[p.id + "__outro"];
  if (p.type === "checkbox") return v.map(x => x === "Outro" && outro ? `Outro: ${outro}` : x).join("; ");
  if (p.type === "radio") return v === "Outro" && outro ? `Outro: ${outro}` : v;
  if (p.type === "matrix") return p.rows.filter(r => v[r]).map(r => `${r}: ${v[r]}`).join("\n");
  return String(v);
}

// ---------- Alterações (diferença entre edição e versão confirmada) ----------
function chavesAlteradas(de = estado.base, para = estado.respostas) {
  const ks = new Set([...Object.keys(de), ...Object.keys(para)]);
  return [...ks].filter(k => !igual(de[k], para[k]));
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

// ---------- Menu ----------
function renderMenu() {
  const menu = $("#menu");
  menu.innerHTML = "";
  [...SECOES, { id: "resultados", titulo: "Resultados", icone: "📈", cor: "#2dd4bf" }].forEach(s => {
    const b = document.createElement("button");
    b.dataset.secao = s.id;
    b.style.setProperty("--c", s.cor);
    b.innerHTML = s.id !== "resultados"
      ? `<span class="rotulo">${s.icone} ${esc(s.titulo)} <span class="num" data-num="${s.id}"></span><span class="ponto-alt" data-alt="${s.id}" hidden>●</span></span><span class="mini"><i data-mini="${s.id}"></i></span>`
      : `<span class="rotulo">${s.icone} ${esc(s.titulo)}</span><span class="num" id="num-resultados"></span>`;
    b.addEventListener("click", () => irPara(s.id));
    menu.appendChild(b);
  });
}
function abrirHistorico() {
  irPara("resultados");
  $$(".sub-aba").forEach(x => x.classList.toggle("ativa", x.dataset.sub === "historico"));
  ["resposta", "historico", "pessoas"].forEach(k => $(`#sub-${k}`).hidden = k !== "historico");
}
function irPara(id) {
  $$("#menu button").forEach(b => b.classList.toggle("ativo", b.dataset.secao === id));
  $$(".secao").forEach(s => s.hidden = s.dataset.secao !== id);
  window.scrollTo(0, 0);
  const btn = $(`#menu button[data-secao="${id}"]`);
  if (btn) btn.scrollIntoView({ block: "nearest", inline: "center" });
  if (id === "resultados") carregarResultados();
  try { history.replaceState(null, "", "#" + id); } catch (e) { /* ignora */ }
}

// ---------- Seções e perguntas ----------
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
                     <button class="btn" data-ir="${prox ? prox.id : "resultados"}">${prox ? esc(prox.titulo) : "Ver resultados"} →</button>`;
    nav.addEventListener("click", e => { const b = e.target.closest("[data-ir]"); if (b && b.dataset.ir) irPara(b.dataset.ir); });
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
      <div class="titulo">${esc(p.label)}${p.req ? `<span class="estrela" title="Obrigatória no formulário oficial">★</span>` : ""}${p.cond ? `<span class="cond-tag">condicional · ${esc(pai)}</span>` : ""}<span class="alt-tag" hidden>alterada</span></div>
    </div>
    ${p.help ? `<p class="ajuda">${esc(p.help)}</p>` : ""}
    <div class="campo"></div>
    <div class="versao-anterior" hidden></div>`;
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
  // desfazer alteração de uma pergunta
  $(".versao-anterior", el).addEventListener("click", e => {
    if (!e.target.closest(".desfazer")) return;
    [p.id, p.id + "__outro"].forEach(k => { if (k in estado.base) estado.respostas[k] = clone(estado.base[k]); else delete estado.respostas[k]; });
    preencherCampos(); salvarRascunho();
  });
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
    if (["text", "email", "textarea"].includes(p.type)) {
      $(`[name="${p.id}"]`, el).value = r[p.id] || "";
    } else if (p.type === "radio" || p.type === "checkbox") {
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
    const alt = alteradas.has(p.id);
    el.classList.toggle("alterada", alt);
    $(".alt-tag", el).hidden = !alt;
    const va = $(".versao-anterior", el);
    va.hidden = !alt;
    if (alt) va.innerHTML = `<b>Versão confirmada:</b> ${esc(formatar(p, estado.base) || "— (sem resposta)").replace(/\n/g, "<br>")} <button type="button" class="desfazer">↺ desfazer</button>`;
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
    if (ponto) ponto.hidden = !s.perguntas.some(p => alteradas.has(p.id));
  });
  const n = alteradas.size;
  const pend = $("#pendentes");
  pend.textContent = n ? `${n} pergunta(s) alterada(s) – não confirmadas` : "Sem alterações pendentes";
  pend.classList.toggle("editando", n > 0);
  $("#btn-revisar").textContent = n ? `✔ Revisar e confirmar (${n})` : "✔ Revisar e confirmar ajustes";
  $("#btn-descartar").disabled = n === 0;
}

// ---------- Rascunho local (somente as alterações não confirmadas) ----------
function salvarRascunho() {
  try {
    const patch = {};
    chavesAlteradas().forEach(k => patch[k] = k in estado.respostas ? estado.respostas[k] : null);
    localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify({ nome: $("#nome-respondente").value, patch }));
  } catch (e) { /* armazenamento indisponível */ }
}
function lerRascunho() {
  try { return JSON.parse(localStorage.getItem(CHAVE_RASCUNHO) || "null"); } catch (e) { return null; }
}
function aplicarPatch(resp, patch) {
  const novo = clone(resp);
  Object.entries(patch || {}).forEach(([k, v]) => { if (v === null || vazio(v)) delete novo[k]; else novo[k] = v; });
  return novo;
}

// ---------- Banco ----------
async function carregarOficial() {
  if (!db) throw new Error("Biblioteca do Supabase não carregada (verifique a internet).");
  const { data, error } = await db.from(TABELA).select("*").eq("chave", CHAVE_OFICIAL).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("A resposta da Embrapa Mandioca e Fruticultura não foi encontrada. Execute o script criar_banco_ibge.sql no Supabase.");
  return data;
}

async function iniciarDados() {
  const s = $("#status-db");
  const rasc = lerRascunho();
  if (rasc?.nome) $("#nome-respondente").value = rasc.nome;
  try {
    estado.registro = await carregarOficial();
    estado.base = clone(estado.registro.respostas);
    estado.online = true;
    s.textContent = `● banco conectado · versão de ${dataBR(estado.registro.atualizado_em)}`; s.className = "status-db ok";
  } catch (e) {
    console.error(e);
    estado.base = clone(EXEMPLO);
    estado.online = false;
    s.textContent = "● modo offline"; s.className = "status-db erro"; s.title = e.message || String(e);
    const av = $("#aviso-offline");
    av.hidden = false;
    av.innerHTML = `⚠️ <b>Sem acesso ao banco.</b> ${esc(e.message || e)} Você vê a resposta-base e pode editar; as alterações ficam guardadas neste navegador, mas só podem ser confirmadas quando o banco estiver acessível.`;
  }
  estado.respostas = aplicarPatch(estado.base, rasc?.patch);
  preencherCampos();
  const n = perguntasAlteradas().length;
  if (n) toast(`${n} alteração(ões) não confirmada(s) foram restauradas deste navegador.`, "ok");
}

// ---------- Revisão e confirmação ----------
function abrirModal(titulo, corpo, rodape = null) {
  $("#modal-titulo").textContent = titulo;
  $("#modal-corpo").innerHTML = corpo;
  const r = $("#modal-rodape");
  r.hidden = !rodape; r.innerHTML = rodape || "";
  $("#modal").hidden = false;
}
function fecharModal() { $("#modal").hidden = true; }

function tabelaAlteracoes(lista) {
  if (!lista.length) return `<p class="vazio">Nenhuma alteração.</p>`;
  return `<div class="tabela-wrap"><table class="tabela diff">
    <thead><tr><th>Pergunta</th><th>Antes</th><th>Depois</th></tr></thead><tbody>
    ${lista.map(a => `<tr><td><span class="codigo-mini">${esc(a.codigo)}</span>${esc(a.pergunta)}</td>
      <td class="antes">${esc(a.antes || "—").replace(/\n/g, "<br>")}</td>
      <td class="depois">${esc(a.depois || "—").replace(/\n/g, "<br>")}</td></tr>`).join("")}
    </tbody></table></div>`;
}

function revisar() {
  const lista = descreverAlteracoes(estado.base, estado.respostas);
  if (!lista.length) return toast("Não há alterações para confirmar.");
  const avisoE1b = (() => {
    const v = estado.respostas.E1b || {};
    const n = Object.values(v).filter(x => x === "Alta").length;
    return n > 5 ? `<p class="aviso">Atenção: E1b tem ${n} competências com prioridade “Alta” (o manual permite no máximo 5).</p>` : "";
  })();
  abrirModal(`Revisar ajustes · ${lista.length} pergunta(s) alterada(s)`,
    `<p>Confira as alterações em relação à versão confirmada no banco. Ao confirmar, a resposta oficial da Embrapa Mandioca e Fruticultura é atualizada e o ajuste fica registrado no histórico com o seu nome.</p>
     ${avisoE1b}
     ${tabelaAlteracoes(lista)}
     <div class="confirmacao">
       <label>Seu nome <input type="text" id="conf-nome" value="${esc($("#nome-respondente").value)}" placeholder="Obrigatório para registrar o ajuste"></label>
       <label>Comentário ou justificativa (opcional)<textarea id="conf-coment" placeholder="Ex.: atualizei o número de pessoas da equipe conforme o NAE"></textarea></label>
     </div>`,
    `<button class="btn btn-sec" id="conf-cancelar">Voltar e continuar editando</button>
     <button class="btn btn-pri" id="conf-ok" ${estado.online ? "" : "disabled title='Banco indisponível'"}>✔ Confirmar ajuste</button>`);
  $("#conf-cancelar").onclick = fecharModal;
  $("#conf-ok").onclick = confirmar;
}

async function confirmar() {
  const nome = $("#conf-nome").value.trim();
  if (!nome) { $("#conf-nome").focus(); return toast("Informe seu nome para registrar o ajuste.", "erro"); }
  $("#nome-respondente").value = nome;
  const comentario = $("#conf-coment").value.trim();
  const btn = $("#conf-ok");
  btn.disabled = true; btn.textContent = "Confirmando…";
  try {
    const chaves = chavesAlteradas();
    const patch = {};
    chaves.forEach(k => patch[k] = k in estado.respostas ? estado.respostas[k] : null);

    // Recarrega a versão do banco para não sobrescrever ajustes feitos por outra pessoa
    const atual = await carregarOficial();
    const conflitos = chaves.filter(k => !igual(atual.respostas[k], estado.base[k]));
    if (conflitos.length) {
      const cods = [...new Set(conflitos.map(k => POR_ID[k.replace(/__outro$/, "")]?.code || k))].join(", ");
      if (!confirm(`Outra pessoa alterou ${cods} depois que você abriu a página. Sua versão vai substituir a dela nessas perguntas. Continuar?`)) {
        btn.disabled = false; btn.textContent = "✔ Confirmar ajuste"; return;
      }
    }
    const novo = aplicarPatch(atual.respostas, patch);
    const alteracoes = descreverAlteracoes(atual.respostas, novo);

    const up = await db.from(TABELA).update({
      respostas: novo,
      nome_respondente: nome,
      instituicao: novo.A1 || null,
      unidade: novo.A2 || null,
      percentual: progresso(novo),
      secoes_preenchidas: SECOES.filter(s => progresso(novo, s.id) > 0).map(s => s.id)
    }).eq("id", atual.id).select().single();
    if (up.error) throw up.error;

    const hist = await db.from(TABELA_HIST).insert({
      resposta_id: atual.id, nome_respondente: nome, comentario: comentario || null,
      alteracoes, qtd_alteracoes: alteracoes.length, respostas_depois: novo
    });
    if (hist.error) toast("Resposta atualizada, mas o histórico não foi gravado: " + hist.error.message, "erro");

    estado.registro = up.data;
    estado.base = clone(novo);
    estado.respostas = clone(novo);
    salvarRascunho();
    preencherCampos();
    fecharModal();
    $("#status-db").textContent = `● banco conectado · versão de ${dataBR(up.data.atualizado_em)}`;
    if (!hist.error) toast(`Ajuste confirmado por ${nome} (${alteracoes.length} pergunta(s)) ✔`, "ok");
  } catch (e) {
    console.error(e);
    toast("Erro ao confirmar: " + (e.message || e), "erro");
    btn.disabled = false; btn.textContent = "✔ Confirmar ajuste";
  }
}

function descartar() {
  const n = perguntasAlteradas().length;
  if (!n || !confirm(`Descartar ${n} alteração(ões) não confirmada(s) e voltar à versão do banco?`)) return;
  estado.respostas = clone(estado.base);
  preencherCampos(); salvarRascunho();
  toast("Alterações descartadas.");
}

// ---------- Resultados ----------
function dataBR(d) { return d ? new Date(d).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "–"; }

async function carregarResultados() {
  if (estado.online) {
    try {
      estado.registro = await carregarOficial();
      // atualiza a base sem perder o que está sendo editado
      const patch = {};
      chavesAlteradas().forEach(k => patch[k] = k in estado.respostas ? estado.respostas[k] : null);
      estado.base = clone(estado.registro.respostas);
      estado.respostas = aplicarPatch(estado.base, patch);
      preencherCampos();
      const { data, error } = await db.from(TABELA_HIST).select("*").eq("resposta_id", estado.registro.id).order("criado_em", { ascending: false });
      if (error) throw error;
      estado.historico = data || [];
    } catch (e) { toast("Erro ao carregar resultados: " + (e.message || e), "erro"); }
  }
  renderResultados();
}

function renderResultados() {
  const base = estado.base, hist = estado.historico;
  const pessoas = {};
  hist.forEach(h => {
    const nome = h.nome_respondente || "(sem nome)";
    if (["Carga inicial", "Sistema"].includes(nome)) return;
    pessoas[nome] ??= { ajustes: 0, perguntas: new Set(), ultimo: h.criado_em };
    pessoas[nome].ajustes++;
    (h.alteracoes || []).forEach(a => pessoas[nome].perguntas.add(a.codigo));
    if (h.criado_em > pessoas[nome].ultimo) pessoas[nome].ultimo = h.criado_em;
  });
  const ult = hist[0];
  $("#num-resultados").textContent = hist.length ? `${hist.length} ajuste(s)` : "";
  $("#kpis").innerHTML = [
    ["Preenchimento da resposta oficial", progresso(base) + "%", "#22c55e"],
    ["Ajustes confirmados", hist.length, "#6366f1"],
    ["Pessoas que ajustaram", Object.keys(pessoas).length, "#0ea5e9"],
    ["Último ajuste", ult ? `${ult.nome_respondente || "(sem nome)"} · ${dataBR(ult.criado_em)}` : "–", "#f59e0b"],
    ["Alterações não confirmadas (neste navegador)", perguntasAlteradas().length, "#ef4444"]
  ].map(([r, v, c]) => `<div class="kpi" style="--k:${c}"><div class="v">${esc(v)}</div><div class="r">${esc(r)}</div></div>`).join("");

  // Resposta atual
  const sel = $("#filtro-secao");
  if (!sel.options.length) sel.innerHTML = `<option value="">Todas</option>` + SECOES.map(s => `<option value="${s.id}">${esc(s.titulo)}</option>`).join("");
  renderRespostaAtual();

  // Histórico
  const selP = $("#filtro-pessoa"), atualP = selP.value;
  const nomes = [...new Set(hist.map(h => h.nome_respondente || "(sem nome)"))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  selP.innerHTML = `<option value="">Todas</option>` + nomes.map(n => `<option ${n === atualP ? "selected" : ""}>${esc(n)}</option>`).join("");
  renderHistorico();

  // Por pessoa
  $("#tabela-pessoas tbody").innerHTML = Object.entries(pessoas).sort((a, b) => b[1].ajustes - a[1].ajustes).map(([n, p]) =>
    `<tr><td class="nome">${esc(n)}</td><td>${p.ajustes}</td><td><small>${esc([...p.perguntas].join(", "))}</small></td><td>${dataBR(p.ultimo)}</td></tr>`).join("")
    || `<tr><td colspan="4" class="vazio">Nenhum ajuste confirmado ainda.</td></tr>`;
}

const SISTEMA = ["Carga inicial", "Sistema"];
function renderHistorico() {
  const pessoa = $("#filtro-pessoa").value;
  const cod = $("#filtro-codigo").value.trim().toLowerCase().replace(/\s+/g, "");
  const de = $("#filtro-de").value, ate = $("#filtro-ate").value;
  const semSistema = $("#filtro-sistema").checked;
  const lista = estado.historico.filter(h => {
    const nome = h.nome_respondente || "(sem nome)";
    const dia = new Date(h.criado_em).toLocaleDateString("sv-SE");   // AAAA-MM-DD no fuso local
    if (pessoa && nome !== pessoa) return false;
    if (semSistema && SISTEMA.includes(nome)) return false;
    if (de && dia < de) return false;
    if (ate && dia > ate) return false;
    if (cod && !cod.split(",").some(c => c && (h.alteracoes || []).some(a => String(a.codigo).toLowerCase().startsWith(c)))) return false;
    return true;
  });
  $("#tabela-historico tbody").innerHTML = lista.map(h => `<tr>
      <td>${dataBR(h.criado_em)}</td>
      <td class="nome">${esc(h.nome_respondente || "(sem nome)")}</td>
      <td>${h.qtd_alteracoes ?? (h.alteracoes || []).length} · <small>${esc((h.alteracoes || []).slice(0, 8).map(a => a.codigo).join(", "))}${(h.alteracoes || []).length > 8 ? "…" : ""}</small></td>
      <td>${esc(h.comentario || "")}</td>
      <td class="acoes"><button class="btn btn-sec btn-mini" data-hist="${h.id}">👁 Detalhes</button></td></tr>`).join("");
  const vazio = $("#hist-vazio");
  vazio.hidden = lista.length > 0;
  vazio.textContent = estado.historico.length ? "Nenhum ajuste com os filtros atuais." : (estado.online ? "Nenhum ajuste confirmado ainda." : "Histórico indisponível: sem acesso ao banco.");
}

function renderRespostaAtual() {
  const base = estado.base;
  const fSec = $("#filtro-secao").value;
  const vazias = $("#filtro-vazias").checked;
  // quem alterou cada pergunta por último
  const autor = {};
  [...estado.historico].reverse().forEach(h => (h.alteracoes || []).forEach(a => autor[a.id] = `${h.nome_respondente || "(sem nome)"}, ${dataBR(h.criado_em)}`));
  $("#resposta-atual").innerHTML = SECOES.filter(s => !fSec || s.id === fSec).map(s => {
    const itens = s.perguntas.filter(p => p.type !== "divider" && visivel(p, base) && (vazias || !vazio(base[p.id])));
    if (!itens.length) return "";
    return `<h4 style="background:${s.cor}">${s.icone} ${esc(s.titulo)} · ${progresso(base, s.id)}%</h4><dl>${itens.map(p =>
      `<dt><b>${esc(p.code)}</b> ${esc(p.label)}${autor[p.id] ? `<span class="autor">ajustado por ${esc(autor[p.id])}</span>` : ""}</dt>
       <dd>${esc(formatar(p, base)) || '<span class="nulo">— sem resposta</span>'}</dd>`).join("")}</dl>`;
  }).join("") || `<p class="vazio">Nada a exibir.</p>`;
}

function verHistorico(id) {
  const h = estado.historico.find(x => x.id === id);
  if (!h) return;
  abrirModal(`Ajuste de ${h.nome_respondente || "(sem nome)"} · ${dataBR(h.criado_em)}`,
    `${h.comentario ? `<p class="comentario">💬 ${esc(h.comentario)}</p>` : ""}${tabelaAlteracoes(h.alteracoes || [])}`);
}

// ---------- Exportação ----------
function baixarCSV(nome, linhas) {
  const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const blob = new Blob(["﻿" + linhas.map(l => l.map(q).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function exportarResposta() {
  const linhas = [["seção", "código", "pergunta", "resposta"]];
  PERGUNTAS.forEach(p => {
    if (!visivel(p, estado.base)) return;
    if (p.type === "matrix") p.rows.forEach(r => linhas.push([p.secao.titulo, p.code, `${p.label} – ${r}`, (estado.base[p.id] || {})[r] || ""]));
    else linhas.push([p.secao.titulo, p.code, p.label, formatar(p, estado.base)]);
  });
  baixarCSV(`resposta_embrapa_mandioca_fruticultura_${new Date().toISOString().slice(0, 10)}.csv`, linhas);
}
function exportarHistorico() {
  if (!estado.historico.length) return toast("Não há ajustes no histórico.", "erro");
  const linhas = [["data", "quem ajustou", "comentário", "código", "pergunta", "antes", "depois"]];
  estado.historico.forEach(h => (h.alteracoes || []).forEach(a =>
    linhas.push([dataBR(h.criado_em), h.nome_respondente, h.comentario, a.codigo, a.pergunta, a.antes, a.depois])));
  baixarCSV(`historico_ajustes_${new Date().toISOString().slice(0, 10)}.csv`, linhas);
}

// ---------- Toast ----------
let tTimer;
function toast(msg, tipo = "") {
  const t = $("#toast");
  t.textContent = msg; t.className = "toast on " + tipo;
  clearTimeout(tTimer); tTimer = setTimeout(() => t.className = "toast", 3600);
}

// ---------- Eventos ----------
function ligarEventos() {
  $("#btn-revisar").addEventListener("click", revisar);
  $("#btn-descartar").addEventListener("click", descartar);
  $("#btn-historico").addEventListener("click", abrirHistorico);
  ["#filtro-pessoa", "#filtro-codigo", "#filtro-de", "#filtro-ate", "#filtro-sistema"].forEach(id =>
    $(id).addEventListener(id === "#filtro-codigo" ? "input" : "change", renderHistorico));
  $("#nome-respondente").addEventListener("input", salvarRascunho);
  $("#btn-atualizar").addEventListener("click", carregarResultados);
  $("#btn-csv").addEventListener("click", exportarResposta);
  $("#btn-csv-hist").addEventListener("click", exportarHistorico);
  $("#filtro-secao").addEventListener("change", renderRespostaAtual);
  $("#filtro-vazias").addEventListener("change", renderRespostaAtual);
  $$(".sub-aba").forEach(b => b.addEventListener("click", () => {
    $$(".sub-aba").forEach(x => x.classList.toggle("ativa", x === b));
    ["resposta", "historico", "pessoas"].forEach(k => $(`#sub-${k}`).hidden = b.dataset.sub !== k);
  }));
  $("#tabela-historico").addEventListener("click", e => { const b = e.target.closest("[data-hist]"); if (b) verHistorico(b.dataset.hist); });
  $("#modal-fechar").addEventListener("click", fecharModal);
  $("#modal").addEventListener("click", e => { if (e.target.id === "modal") fecharModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") fecharModal(); });
  window.addEventListener("beforeunload", e => {
    if (perguntasAlteradas().length) { e.preventDefault(); e.returnValue = ""; }
  });
}

// ---------- Inicialização ----------
renderMenu();
renderSecoes();
ligarEventos();
const inicial = location.hash.slice(1);
iniciarDados().finally(() => irPara([...SECOES.map(s => s.id), "resultados"].includes(inicial) ? inicial : SECOES[1].id));
