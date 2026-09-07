const verificarToken = require("../middleware/auth");
const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../database/db");

const router = express.Router();

/* ============================================================
   AVANTE CX - AUTH
   1) /login e /me = autenticação técnica/legada já existente
   2) /crm-login e /crm-me = autenticação do AVANTE CX (usuarios_legado)

   IMPORTANTE:
   - O token CRM usa segredo separado, derivado de JWT_SECRET (ou CRM_JWT_SECRET, se definido).
   - AVANTE_AUTH_SECRET_V1 deve receber exatamente o mesmo segredo
     da Script Property AVANTE_AUTH_SECRET_V1 usada pelo Apps Script.
   ============================================================ */

const CRM_TOKEN_TTL = "6h";
const CRM_LOGIN_MAX_TENTATIVAS = 5;
const CRM_LOGIN_BLOQUEIO_MS = 15 * 60 * 1000;

const tentativasLoginCrm = new Map();

const PERFIS_AVANTE = {
  ADMINISTRADOR: { PODE_DASHBOARD:true, PODE_CLIENTES:true, PODE_JORNADA:true, PODE_FINANCEIRO:true, PODE_PRODUTOS:true, PODE_AGENDA:true, PODE_FUNCIONARIOS:true, PODE_RELATORIOS:true, PODE_CONFIGURACOES:true, PODE_USUARIOS:true },
  GESTOR: { PODE_DASHBOARD:true, PODE_CLIENTES:true, PODE_JORNADA:true, PODE_FINANCEIRO:true, PODE_PRODUTOS:true, PODE_AGENDA:true, PODE_FUNCIONARIOS:true, PODE_RELATORIOS:true, PODE_CONFIGURACOES:true, PODE_USUARIOS:false },
  MENTOR: { PODE_DASHBOARD:true, PODE_CLIENTES:true, PODE_JORNADA:true, PODE_FINANCEIRO:false, PODE_PRODUTOS:true, PODE_AGENDA:true, PODE_FUNCIONARIOS:false, PODE_RELATORIOS:false, PODE_CONFIGURACOES:false, PODE_USUARIOS:false },
  FINANCEIRO: { PODE_DASHBOARD:true, PODE_CLIENTES:false, PODE_JORNADA:false, PODE_FINANCEIRO:true, PODE_PRODUTOS:false, PODE_AGENDA:true, PODE_FUNCIONARIOS:false, PODE_RELATORIOS:true, PODE_CONFIGURACOES:false, PODE_USUARIOS:false },
  COLABORADOR: { PODE_DASHBOARD:true, PODE_CLIENTES:true, PODE_JORNADA:true, PODE_FINANCEIRO:false, PODE_PRODUTOS:false, PODE_AGENDA:true, PODE_FUNCIONARIOS:false, PODE_RELATORIOS:false, PODE_CONFIGURACOES:false, PODE_USUARIOS:false },
  VISUALIZADOR: { PODE_DASHBOARD:true, PODE_CLIENTES:true, PODE_JORNADA:false, PODE_FINANCEIRO:false, PODE_PRODUTOS:false, PODE_AGENDA:true, PODE_FUNCIONARIOS:false, PODE_RELATORIOS:true, PODE_CONFIGURACOES:false, PODE_USUARIOS:false },
  SEM_ACESSO: { PODE_DASHBOARD:false, PODE_CLIENTES:false, PODE_JORNADA:false, PODE_FINANCEIRO:false, PODE_PRODUTOS:false, PODE_AGENDA:false, PODE_FUNCIONARIOS:false, PODE_RELATORIOS:false, PODE_CONFIGURACOES:false, PODE_USUARIOS:false }
};

function boolSistema(valor) {
  if (valor === true || valor === 1) return true;
  const v = String(valor ?? "").trim().toUpperCase();
  return ["TRUE", "1", "SIM", "S", "YES", "Y"].includes(v);
}

function perfilSeguro(perfil) {
  const chave = String(perfil || "").trim().toUpperCase();
  return Object.prototype.hasOwnProperty.call(PERFIS_AVANTE, chave) ? chave : "SEM_ACESSO";
}

function resolverPermissoes(usuario) {
  const perfil = perfilSeguro(usuario.perfil);
  if (perfil === "SEM_ACESSO") return { ...PERFIS_AVANTE.SEM_ACESSO };

  const permissoes = { ...PERFIS_AVANTE[perfil] };

  Object.keys(permissoes).forEach((campo) => {
    if (campo === "PODE_AGENDA") {
      permissoes[campo] = true;
      return;
    }
    const coluna = campo.toLowerCase();
    if (usuario[coluna] !== "" && usuario[coluna] !== null && usuario[coluna] !== undefined) {
      permissoes[campo] = boolSistema(usuario[coluna]);
    }
  });

  permissoes.PODE_AGENDA = true;
  return permissoes;
}

function resolverFotoUrl(usuario) {
  const fotoId = String(usuario.foto_id || "").trim();
  if (fotoId) {
    return "https://drive.google.com/thumbnail?id=" + encodeURIComponent(fotoId) + "&sz=w300";
  }
  return String(usuario.foto_url || "").trim();
}

function montarUsuarioPublico(usuario) {
  return {
    id: usuario.usuario_id,
    nome: usuario.nome || usuario.login || "Usuário",
    email: usuario.email || "",
    fotoId: usuario.foto_id || "",
    fotoUrl: resolverFotoUrl(usuario),
    login: usuario.login || "",
    perfil: perfilSeguro(usuario.perfil),
    idFuncionario: usuario.id_funcionario || "",
    primeiroAcesso: boolSistema(usuario.primeiro_acesso),
    permissoes: resolverPermissoes(usuario)
  };
}

function hashSenhaLegada(senha, salt) {
  const segredo = String(process.env.AVANTE_AUTH_SECRET_V1 || "");
  if (!segredo) throw new Error("AVANTE_AUTH_SECRET_V1 não configurado no Railway");
  return crypto.createHmac("sha256", segredo)
    .update(`${String(salt || "")}|${String(senha || "")}`, "utf8")
    .digest("hex");
}

function segredoCrmJwt() {
  const dedicado = String(process.env.CRM_JWT_SECRET || "").trim();
  if (dedicado) return dedicado;

  const base = String(process.env.JWT_SECRET || "").trim();
  if (!base) throw new Error("JWT_SECRET não configurado no Railway");

  /*
   * Derivação por domínio: o token CRM NÃO valida no middleware
   * técnico que usa JWT_SECRET diretamente.
   */
  return crypto
    .createHmac("sha256", base)
    .update("AVANTE_CRM_WEB_V1", "utf8")
    .digest("hex");
}

function chaveRateLimit(req, identificador) {
  const ip = String(req.headers["x-forwarded-for"] || req.ip || "").split(",")[0].trim();
  return `${ip}|${String(identificador || "").trim().toLowerCase()}`;
}

function verificarRateLimitCrm(chave) {
  const atual = tentativasLoginCrm.get(chave);
  if (!atual) return;
  if (atual.bloqueadoAte && atual.bloqueadoAte > Date.now()) {
    const erro = new Error("Muitas tentativas de login. Aguarde alguns minutos e tente novamente.");
    erro.statusCode = 429;
    throw erro;
  }
  if (atual.bloqueadoAte && atual.bloqueadoAte <= Date.now()) tentativasLoginCrm.delete(chave);
}

function registrarFalhaCrm(chave) {
  const atual = tentativasLoginCrm.get(chave) || { tentativas: 0, bloqueadoAte: 0 };
  atual.tentativas += 1;
  if (atual.tentativas >= CRM_LOGIN_MAX_TENTATIVAS) atual.bloqueadoAte = Date.now() + CRM_LOGIN_BLOQUEIO_MS;
  tentativasLoginCrm.set(chave, atual);
}

function limparFalhasCrm(chave) {
  tentativasLoginCrm.delete(chave);
}

function verificarTokenCrm(req, res, next) {
  try {
    const cabecalho = String(req.headers.authorization || "");
    const token = cabecalho.startsWith("Bearer ") ? cabecalho.slice(7).trim() : "";
    if (!token) return res.status(401).json({ autenticado:false, erro:"Sessão não informada" });

    const payload = jwt.verify(token, segredoCrmJwt(), {
      issuer: "avante-cx",
      audience: "avante-cx-web"
    });

    if (payload.tipo !== "crm") return res.status(401).json({ autenticado:false, erro:"Sessão inválida" });
    req.usuarioCrm = payload;
    next();
  } catch (erro) {
    return res.status(401).json({ autenticado:false, expirada:erro?.name === "TokenExpiredError", erro:"Sessão inválida ou expirada" });
  }
}

router.get("/crm-auth-status", async (req, res) => {
  try {
    const banco = await db.query(`SELECT COUNT(*)::int AS total FROM usuarios_legado`);
    res.json({
      sucesso:true,
      authCrm:"pronto",
      banco:"conectado",
      usuariosLegado:banco.rows[0]?.total || 0,
      segredoSenhaConfigurado:!!process.env.AVANTE_AUTH_SECRET_V1,
      segredoJwtConfigurado:!!(process.env.CRM_JWT_SECRET || process.env.JWT_SECRET)
    });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ sucesso:false, erro:"Falha ao validar autenticação CRM" });
  }
});

router.post("/crm-login", async (req, res) => {
  try {
    const identificador = String(req.body?.identificador || req.body?.login || req.body?.email || "").trim();
    const senha = String(req.body?.senha || "");

    if (!identificador || !senha) return res.status(400).json({ erro:"Informe login e senha." });

    const chaveRate = chaveRateLimit(req, identificador);
    verificarRateLimitCrm(chaveRate);

    const resultado = await db.query(`
      SELECT *
      FROM usuarios_legado
      WHERE LOWER(COALESCE(login, '')) = LOWER($1)
         OR LOWER(COALESCE(email, '')) = LOWER($1)
      LIMIT 1
    `, [identificador]);

    if (!resultado.rows.length) {
      registrarFalhaCrm(chaveRate);
      return res.status(401).json({ erro:"Login ou senha inválidos." });
    }

    const usuario = resultado.rows[0];

    if (String(usuario.status || "").trim().toUpperCase() !== "ATIVO") {
      registrarFalhaCrm(chaveRate);
      return res.status(401).json({ erro:"Login ou senha inválidos." });
    }

    if (!usuario.senha_hash || !usuario.senha_salt) {
      registrarFalhaCrm(chaveRate);
      return res.status(401).json({ erro:"Login ou senha inválidos." });
    }

    const hashInformado = hashSenhaLegada(senha, usuario.senha_salt);
    const hashSalvo = String(usuario.senha_hash || "");
    const a = Buffer.from(hashInformado, "utf8");
    const b = Buffer.from(hashSalvo, "utf8");
    const senhaCorreta = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!senhaCorreta) {
      registrarFalhaCrm(chaveRate);
      return res.status(401).json({ erro:"Login ou senha inválidos." });
    }

    limparFalhasCrm(chaveRate);

    const usuarioPublico = montarUsuarioPublico(usuario);
    const token = jwt.sign({
      tipo:"crm",
      id:usuario.usuario_id,
      login:usuario.login || "",
      email:usuario.email || "",
      perfil:usuarioPublico.perfil
    }, segredoCrmJwt(), {
      expiresIn:CRM_TOKEN_TTL,
      issuer:"avante-cx",
      audience:"avante-cx-web"
    });

    db.query(`
      UPDATE usuarios_legado
      SET ultimo_acesso = NOW(), data_atualizacao = NOW()
      WHERE usuario_id = $1
    `, [usuario.usuario_id]).catch((erro) => {
      console.warn("Não foi possível atualizar ultimo_acesso:", erro?.message || erro);
    });

    res.json({
      sucesso:true,
      sessionToken:token,
      usuario:usuarioPublico,
      primeiroAcesso:usuarioPublico.primeiroAcesso,
      expiraEmSegundos:6 * 60 * 60
    });
  } catch (erro) {
    console.error(erro);
    const status = Number(erro?.statusCode) || 500;
    res.status(status).json({ erro:status === 429 ? erro.message : "Erro ao realizar login no AVANTE CX." });
  }
});


/* ============================================================
   PRIMEIRO ACESSO CRM - DEFINIR NOVA SENHA
   Usa o MESMO JWT emitido por /crm-login.
   ============================================================ */

router.post(
  "/crm-primeiro-acesso/senha",
  verificarTokenCrm,
  async (req, res) => {
    try {
      const senha =
        String(
          req.body?.senha ||
          ""
        );

      validarSenhaUsuarioCrm(
        senha
      );

      const usuarioR =
        await db.query(
          `SELECT *
           FROM usuarios_legado
           WHERE usuario_id=$1
           LIMIT 1`,
          [req.usuarioCrm.id]
        );

      if (!usuarioR.rows.length) {
        return res.status(401).json({
          autenticado: false,
          erro: "Usuário não encontrado."
        });
      }

      const usuarioAtual =
        usuarioR.rows[0];

      if (
        String(
          usuarioAtual.status ||
          ""
        )
          .trim()
          .toUpperCase() !== "ATIVO"
      ) {
        return res.status(403).json({
          autenticado: false,
          erro: "Usuário inativo."
        });
      }

      /*
       * A rota é exclusiva para primeiro acesso.
       * Evita reutilização indevida do endpoint depois
       * que a senha definitiva já foi criada.
       */
      if (
        !boolSistema(
          usuarioAtual.primeiro_acesso
        )
      ) {
        return res.status(409).json({
          erro:
            "O primeiro acesso deste usuário já foi concluído."
        });
      }

      const salt =
        gerarSaltUsuarioCrm();

      const hash =
        hashSenhaLegada(
          senha,
          salt
        );

      const atualizadoR =
        await db.query(
          `UPDATE usuarios_legado
           SET
             senha_hash=$1,
             senha_salt=$2,
             primeiro_acesso=FALSE,
             ultima_troca_senha=NOW(),
             data_atualizacao=NOW()
           WHERE usuario_id=$3
           RETURNING *`,
          [
            hash,
            salt,
            req.usuarioCrm.id
          ]
        );

      const atualizado =
        atualizadoR.rows[0];

      const usuarioPublico =
        montarUsuarioPublico(
          atualizado
        );

      /*
       * Emite um JWT novo usando EXATAMENTE o mesmo
       * segredo/issuer/audience do login comum.
       */
      const novoToken =
        jwt.sign(
          {
            tipo: "crm",
            id:
              atualizado.usuario_id,
            login:
              atualizado.login || "",
            email:
              atualizado.email || "",
            perfil:
              usuarioPublico.perfil
          },
          segredoCrmJwt(),
          {
            expiresIn:
              CRM_TOKEN_TTL,
            issuer:
              "avante-cx",
            audience:
              "avante-cx-web"
          }
        );

      return res.json({
        sucesso: true,
        mensagem:
          "Nova senha definida com sucesso.",
        sessionToken:
          novoToken,
        usuario:
          usuarioPublico,
        primeiroAcesso:
          false
      });

    } catch (erro) {
      console.error(
        "POST /crm-primeiro-acesso/senha:",
        erro
      );

      const status =
        Number(
          erro?.statusCode
        ) || 500;

      return res
        .status(status)
        .json({
          erro:
            status >= 500
              ? "Erro ao concluir o primeiro acesso."
              : String(
                  erro?.message ||
                  erro
                )
        });
    }
  }
);



/* ============================================================
   CONFIGURAÇÕES / STATUS DO SISTEMA - Node/PostgreSQL
   Usa o mesmo JWT CRM do login.
   ============================================================ */

async function exigirPermissaoConfiguracoesCrm(req) {
  const r = await db.query(
    `SELECT *
     FROM usuarios_legado
     WHERE usuario_id=$1
     LIMIT 1`,
    [req.usuarioCrm.id]
  );

  if (!r.rows.length) {
    const erro = new Error("Usuário não encontrado.");
    erro.statusCode = 401;
    throw erro;
  }

  const usuario = r.rows[0];

  if (
    String(usuario.status || "")
      .trim()
      .toUpperCase() !== "ATIVO"
  ) {
    const erro = new Error("Usuário inativo.");
    erro.statusCode = 403;
    throw erro;
  }

  const permissoes = resolverPermissoes(usuario);

  if (!permissoes.PODE_CONFIGURACOES) {
    const erro = new Error(
      "Você não possui permissão para acessar Configurações."
    );
    erro.statusCode = 403;
    throw erro;
  }

  return usuario;
}

async function contarTabelaConfigCrm(tabela) {
  try {
    const r = await db.query(
      `SELECT COUNT(*)::int AS total FROM ${tabela}`
    );

    const total =
      Number(r.rows?.[0]?.total || 0);

    return {
      online: true,
      ok: true,
      sucesso: true,
      total,
      registros: total
    };

  } catch (erro) {
    console.error(
      "Status Configurações - " + tabela + ":",
      erro
    );

    return {
      online: false,
      ok: false,
      sucesso: false,
      total: 0,
      registros: 0,
      erro: "Módulo temporariamente indisponível."
    };
  }
}

router.get(
  "/crm-config-status",
  verificarTokenCrm,
  async (req, res) => {
    try {
      await exigirPermissaoConfiguracoesCrm(req);

      const inicio = Date.now();

      const [
        clientes,
        leads,
        oportunidades,
        bancos,
        receber,
        pagar,
        fluxo,
        comissoes,
        jornadaBase,
        metas,
        atividades,
        sessoes,
        agenda,
        funcionarios,
        usuarios
      ] = await Promise.all([
        contarTabelaConfigCrm("clientes"),
        contarTabelaConfigCrm("leads"),
        contarTabelaConfigCrm("oportunidades"),
        contarTabelaConfigCrm("bancos_financeiro"),
        contarTabelaConfigCrm("contas_receber"),
        contarTabelaConfigCrm("contas_pagar"),
        contarTabelaConfigCrm("fluxo_caixa"),
        contarTabelaConfigCrm("comissoes"),
        contarTabelaConfigCrm("jornada"),
        contarTabelaConfigCrm("metas"),
        contarTabelaConfigCrm("atividades"),
        contarTabelaConfigCrm("sessoes"),
        contarTabelaConfigCrm("agenda"),
        contarTabelaConfigCrm("funcionarios"),
        contarTabelaConfigCrm("usuarios_legado")
      ]);

      const financeiroOnline =
        bancos.online &&
        receber.online &&
        pagar.online &&
        fluxo.online &&
        comissoes.online;

      const financeiroTotal =
        bancos.total +
        receber.total +
        pagar.total +
        fluxo.total +
        comissoes.total;

      const jornadaOnline =
        jornadaBase.online &&
        metas.online &&
        atividades.online &&
        sessoes.online;

      const jornadaTotal =
        jornadaBase.total +
        metas.total +
        atividades.total +
        sessoes.total;

      const modulos = {
        clientes,
        leads,
        oportunidades,

        financeiro: {
          online: financeiroOnline,
          ok: financeiroOnline,
          sucesso: financeiroOnline,
          total: financeiroTotal,
          registros: financeiroTotal,
          detalhes: {
            bancos_financeiro: bancos.total,
            contas_receber: receber.total,
            contas_pagar: pagar.total,
            fluxo_caixa: fluxo.total,
            comissoes: comissoes.total
          }
        },

        jornada: {
          online: jornadaOnline,
          ok: jornadaOnline,
          sucesso: jornadaOnline,
          total: jornadaTotal,
          registros: jornadaTotal,
          detalhes: {
            jornada: jornadaBase.total,
            metas: metas.total,
            atividades: atividades.total,
            sessoes: sessoes.total
          }
        },

        sessoes,
        agenda,
        funcionarios,
        usuarios
      };

      const falhas =
        Object.keys(modulos)
          .filter(
            (nome) =>
              modulos[nome]?.online !== true
          );

      return res.json({
        sucesso: falhas.length === 0,
        status:
          falhas.length === 0
            ? "OK"
            : "ATENCAO",
        fonte: "API_POSTGRESQL",
        modulos,

        // Compatibilidade direta com versões antigas da tela
        ...modulos,

        falhas,
        atualizadoEm:
          new Date().toISOString(),
        tempoMs:
          Date.now() - inicio
      });

    } catch (erro) {
      console.error(
        "GET /crm-config-status:",
        erro
      );

      const status =
        Number(erro?.statusCode) || 500;

      return res
        .status(status)
        .json({
          erro:
            status >= 500
              ? "Erro ao verificar o status do sistema."
              : String(erro?.message || erro)
        });
    }
  }
);


router.get("/crm-me", verificarTokenCrm, async (req, res) => {
  try {
    const resultado = await db.query(`
      SELECT *
      FROM usuarios_legado
      WHERE usuario_id = $1
      LIMIT 1
    `, [req.usuarioCrm.id]);

    if (!resultado.rows.length) return res.status(401).json({ autenticado:false, erro:"Usuário não encontrado." });

    const usuario = resultado.rows[0];
    if (String(usuario.status || "").trim().toUpperCase() !== "ATIVO") {
      return res.status(403).json({ autenticado:false, erro:"Usuário inativo." });
    }

    res.json({ autenticado:true, usuario:montarUsuarioPublico(usuario) });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ autenticado:false, erro:"Erro ao validar sessão." });
  }
});


/* ============================================================
   DASHBOARD CRM - Node/PostgreSQL
   Usa o mesmo JWT CRM do /crm-login.
   ============================================================ */

router.get("/crm-dashboard", verificarTokenCrm, async (req, res) => {
  try {
    /*
     * Evita qualquer consulta travada segurar o Dashboard.
     * 5 segundos por statement nesta rota.
     */
    await db.query(`SET statement_timeout = '5000ms'`);

    const usuarioResultado = await db.query(
      `SELECT *
       FROM usuarios_legado
       WHERE usuario_id = $1
       LIMIT 1`,
      [req.usuarioCrm.id]
    );

    if (!usuarioResultado.rows.length) {
      return res.status(401).json({
        erro: "Usuário não encontrado."
      });
    }

    const usuario = usuarioResultado.rows[0];
    const publico = montarUsuarioPublico(usuario);

    if (!publico.permissoes?.PODE_DASHBOARD) {
      return res.status(403).json({
        erro: "Você não possui permissão para acessar o Dashboard."
      });
    }

    async function numeroSeguro(sql, params = []) {
      try {
        const r = await db.query(sql, params);
        return Number(r.rows?.[0]?.total || 0);
      } catch (erro) {
        console.warn("Dashboard count ignorado:", erro?.message || erro);
        return 0;
      }
    }

    async function valorSeguro(sql, params = []) {
      try {
        const r = await db.query(sql, params);
        return Number(r.rows?.[0]?.valor || 0);
      } catch (erro) {
        console.warn("Dashboard valor ignorado:", erro?.message || erro);
        return 0;
      }
    }

    async function linhasSeguro(sql, params = []) {
      try {
        const r = await db.query(sql, params);
        return Array.isArray(r.rows) ? r.rows : [];
      } catch (erro) {
        console.warn("Dashboard linhas ignoradas:", erro?.message || erro);
        return [];
      }
    }

    /*
     * Consultas pequenas e paralelas.
     * Não usamos SELECT * de tabelas inteiras.
     */
    const [
      totalClientes,
      clientesAtivos,
      totalLeads,
      totalVendas,
      receitaRecebida,
      statusClientes
    ] = await Promise.all([
      numeroSeguro(`SELECT COUNT(*)::int AS total FROM clientes`),

      numeroSeguro(
        `SELECT COUNT(*)::int AS total
         FROM clientes
         WHERE
           COALESCE(ativo, TRUE) <> FALSE
           AND UPPER(COALESCE(status_cliente, status, '')) = 'ATIVO'`
      ),

      numeroSeguro(`SELECT COUNT(*)::int AS total FROM leads`),

      numeroSeguro(
        `SELECT COUNT(*)::int AS total
         FROM oportunidades
         WHERE UPPER(COALESCE(status, '')) IN
           ('GANHO','GANHA','FECHADO','FECHADA','VENDIDO','VENDA')`
      ),

      valorSeguro(
        `SELECT COALESCE(SUM(
           COALESCE(
             valor_pago,
             valor_recebido,
             inter_valor_recebido,
             0
           )
         ),0)::numeric AS valor
         FROM contas_receber`
      ),

      linhasSeguro(
        `SELECT
           UPPER(COALESCE(status_cliente, status, 'SEM_STATUS')) AS status,
           COUNT(*)::int AS total
         FROM clientes
         GROUP BY 1
         ORDER BY 1`
      )
    ]);

    const clientesPorStatus = {};

    statusClientes.forEach((item) => {
      clientesPorStatus[String(item.status || "SEM_STATUS")] =
        Number(item.total || 0);
    });

    /*
     * Agenda fica opcional nesta etapa.
     * Se a tabela/colunas ainda diferirem, o Dashboard continua carregando.
     */
    let proximosEventos = [];

    try {
      const agenda = await linhasSeguro(
        `SELECT *
         FROM agenda
         WHERE
           UPPER(COALESCE(status,'AGENDADO')) <> 'CANCELADO'
           AND data IS NOT NULL
           AND data <=
             (
               (CURRENT_TIMESTAMP AT TIME ZONE 'America/Bahia')::date
               + INTERVAL '5 days'
             )
           AND (
             data >
               (CURRENT_TIMESTAMP AT TIME ZONE 'America/Bahia')::date
             OR (
               data =
                 (CURRENT_TIMESTAMP AT TIME ZONE 'America/Bahia')::date
               AND
                 COALESCE(
                   NULLIF(hora_fim::text,''),
                   NULLIF(hora_inicio::text,''),
                   '23:59'
                 )::time >=
                 (CURRENT_TIMESTAMP AT TIME ZONE 'America/Bahia')::time
             )
           )
         ORDER BY
           data ASC,
           hora_inicio ASC NULLS LAST,
           id ASC
         LIMIT 50`
      );

      proximosEventos = agenda.map((evento) => ({
        AGENDA_ID: evento.agenda_id || evento.id || "",
        TITULO: evento.titulo || evento.nome || "Compromisso",
        DATA: evento.data || evento.data_evento || "",
        HORA_INICIO: evento.hora_inicio || evento.horario || "",
        HORA_FIM: evento.hora_fim || "",
        LOCAL: evento.local || evento.local_evento || "",
        STATUS: evento.status || "AGENDADO"
      }));
    } catch (e) {
      proximosEventos = [];
    }

    return res.json({
      sucesso: true,
      fonte: "API_POSTGRESQL",
      dashboard: {
        empresa: "AVANTE",
        sistema: "AVANTE CX",
        versao: "2.0.0",
        resumo: {
          clientes: totalClientes,
          clientesAtivos,
          leads: totalLeads,
          vendas: totalVendas,
          receitaRecebida
        },
        clientesPorStatus,
        leadsPorEtapa: {},
        oportunidadesPorStatus: {},
        fraseDoDia: {
          data: new Intl.DateTimeFormat(
            "pt-BR",
            { timeZone: "America/Bahia" }
          ).format(new Date())
        },
        proximosCompromissos: proximosEventos,
        proximosEventos,
        agenda: {
          eventos: proximosEventos
        },
        usuario: {
          nome: publico.nome,
          email: publico.email,
          perfil: publico.perfil
        },
        atualizadoEm: new Date().toISOString()
      }
    });

  } catch (erro) {
    console.error("CRM Dashboard:", erro);

    return res.status(500).json({
      erro: "Erro ao carregar Dashboard.",
      detalhe:
        process.env.NODE_ENV === "production"
          ? undefined
          : String(erro?.message || erro)
    });
  }
});



/* ============================================================
   USUÁRIOS E ACESSOS CRM - Node/PostgreSQL
   Frontend -> JWT CRM -> Railway -> PostgreSQL
   ============================================================ */

const CAMPOS_PERMISSAO_CRM = [
  "PODE_DASHBOARD",
  "PODE_CLIENTES",
  "PODE_JORNADA",
  "PODE_FINANCEIRO",
  "PODE_PRODUTOS",
  "PODE_AGENDA",
  "PODE_FUNCIONARIOS",
  "PODE_RELATORIOS",
  "PODE_CONFIGURACOES",
  "PODE_USUARIOS"
];

function normalizarLoginUsuarioCrm(valor) {
  return String(valor || "").trim().toLowerCase();
}

function validarSenhaUsuarioCrm(senha) {
  const valor = String(senha || "");

  if (valor.length < 8) {
    const erro = new Error("A senha deve possuir pelo menos 8 caracteres.");
    erro.statusCode = 400;
    throw erro;
  }

  if (!/[A-Za-z]/.test(valor) || !/\d/.test(valor)) {
    const erro = new Error("A senha deve possuir letras e números.");
    erro.statusCode = 400;
    throw erro;
  }
}

function gerarSaltUsuarioCrm() {
  return (
    crypto.randomUUID().replace(/-/g, "") +
    crypto.randomUUID().replace(/-/g, "")
  );
}

function gerarSenhaTemporariaCrm() {
  return (
    "Av" +
    crypto.randomBytes(4).toString("hex") +
    "9"
  );
}

function usuarioAdminPublicoCrm(row) {
  if (!row) return null;

  const permissoes = resolverPermissoes(row);

  const fotoUrl = resolverFotoUrl(row);

  return {
    USUARIO_ID: row.usuario_id || "",
    NOME: row.nome || "",
    EMAIL: row.email || "",
    LOGIN: row.login || "",
    PERFIL: perfilSeguro(row.perfil),
    STATUS: String(row.status || "ATIVO").toUpperCase(),
    ID_FUNCIONARIO: row.id_funcionario || "",
    PRIMEIRO_ACESSO: boolSistema(row.primeiro_acesso),
    TEM_SENHA: !!String(row.senha_hash || "").trim(),
    ULTIMO_ACESSO: row.ultimo_acesso || "",
    FOTO_ID: row.foto_id || "",
    FOTO_URL: fotoUrl || "",
    ...permissoes
  };
}

async function exigirPermissaoUsuariosCrm(req) {
  const r = await db.query(
    `SELECT *
     FROM usuarios_legado
     WHERE usuario_id=$1
     LIMIT 1`,
    [req.usuarioCrm.id]
  );

  if (!r.rows.length) {
    const erro = new Error("Usuário não encontrado.");
    erro.statusCode = 401;
    throw erro;
  }

  const usuario = r.rows[0];

  if (
    String(usuario.status || "")
      .trim()
      .toUpperCase() !== "ATIVO"
  ) {
    const erro = new Error("Usuário inativo.");
    erro.statusCode = 403;
    throw erro;
  }

  const permissoes = resolverPermissoes(usuario);

  if (!permissoes.PODE_USUARIOS) {
    const erro = new Error(
      "Você não possui permissão para acessar Usuários e Acessos."
    );
    erro.statusCode = 403;
    throw erro;
  }

  return usuario;
}

function payloadUsuarioCrm(body, existente = null) {
  const dados = body && typeof body === "object" ? body : {};

  const nome = String(
    dados.NOME ?? dados.nome ?? existente?.nome ?? ""
  ).trim();

  const email = String(
    dados.EMAIL ?? dados.email ?? existente?.email ?? ""
  ).trim().toLowerCase();

  const login = normalizarLoginUsuarioCrm(
    dados.LOGIN ?? dados.login ?? existente?.login ?? ""
  );

  const perfil = perfilSeguro(
    dados.PERFIL ?? dados.perfil ?? existente?.perfil ?? "VISUALIZADOR"
  );

  const status = String(
    dados.STATUS ?? dados.status ?? existente?.status ?? "ATIVO"
  )
    .trim()
    .toUpperCase();

  const idFuncionario = String(
    dados.ID_FUNCIONARIO ??
    dados.idFuncionario ??
    dados.funcionarioId ??
    existente?.id_funcionario ??
    ""
  ).trim();

  if (!nome) {
    const erro = new Error("Informe o nome do usuário.");
    erro.statusCode = 400;
    throw erro;
  }

  if (!email || !email.includes("@")) {
    const erro = new Error("Informe um e-mail válido.");
    erro.statusCode = 400;
    throw erro;
  }

  if (!login) {
    const erro = new Error("Informe o login do usuário.");
    erro.statusCode = 400;
    throw erro;
  }

  if (!/^[a-z0-9._-]+$/i.test(login)) {
    const erro = new Error(
      "O login pode conter apenas letras, números, ponto, hífen ou underline."
    );
    erro.statusCode = 400;
    throw erro;
  }

  if (!["ATIVO", "INATIVO"].includes(status)) {
    const erro = new Error("Status de usuário inválido.");
    erro.statusCode = 400;
    throw erro;
  }

  if (perfil === "SEM_ACESSO") {
    const erro = new Error("Perfil de usuário inválido.");
    erro.statusCode = 400;
    throw erro;
  }

  const basePerfil = {
    ...PERFIS_AVANTE[perfil]
  };

  const permissoes = {};

  CAMPOS_PERMISSAO_CRM.forEach((campo) => {
    if (campo === "PODE_AGENDA") {
      permissoes[campo] = true;
      return;
    }

    if (
      Object.prototype.hasOwnProperty.call(dados, campo)
    ) {
      permissoes[campo] = boolSistema(dados[campo]);
      return;
    }

    const coluna = campo.toLowerCase();

    if (
      Object.prototype.hasOwnProperty.call(dados, coluna)
    ) {
      permissoes[campo] = boolSistema(dados[coluna]);
      return;
    }

    if (
      existente &&
      existente[coluna] !== null &&
      existente[coluna] !== undefined &&
      existente[coluna] !== ""
    ) {
      permissoes[campo] = boolSistema(existente[coluna]);
      return;
    }

    permissoes[campo] = !!basePerfil[campo];
  });

  permissoes.PODE_AGENDA = true;

  return {
    nome,
    email,
    login,
    perfil,
    status,
    idFuncionario,
    permissoes,
    senhaTemporaria: String(
      dados.SENHA_TEMPORARIA ??
      dados.senhaTemporaria ??
      dados.SENHA ??
      dados.senha ??
      ""
    )
  };
}

async function verificarDuplicidadeUsuarioCrm({
  usuarioId = "",
  email,
  login
}) {
  const r = await db.query(
    `SELECT usuario_id, email, login
     FROM usuarios_legado
     WHERE
       (
         LOWER(COALESCE(email,'')) = LOWER($1)
         OR LOWER(COALESCE(login,'')) = LOWER($2)
       )
       AND usuario_id <> COALESCE(NULLIF($3,''), '__NENHUM__')
     LIMIT 1`,
    [email, login, usuarioId]
  );

  if (!r.rows.length) return;

  const atual = r.rows[0];

  if (
    String(atual.email || "").trim().toLowerCase() ===
    String(email || "").trim().toLowerCase()
  ) {
    const erro = new Error(
      "Já existe um usuário cadastrado com este e-mail."
    );
    erro.statusCode = 409;
    throw erro;
  }

  const erro = new Error(
    "Já existe um usuário cadastrado com este login."
  );
  erro.statusCode = 409;
  throw erro;
}

router.get(
  "/crm-usuarios",
  verificarTokenCrm,
  async (req, res) => {
    try {
      await exigirPermissaoUsuariosCrm(req);

      const [usuariosR, funcionariosR] = await Promise.all([
        db.query(
          `SELECT *
           FROM usuarios_legado
           ORDER BY nome ASC NULLS LAST, usuario_id ASC`
        ),
        db.query(
          `SELECT *
           FROM funcionarios
           ORDER BY nome_completo ASC NULLS LAST, funcionario_id ASC`
        ).catch((erro) => {
          console.error(
            "Erro ao carregar funcionários para Usuários e Acessos:",
            erro
          );
          return { rows: [] };
        })
      ]);

      const funcionariosAtivos =
        (funcionariosR.rows || [])
          .filter((f) => {
            const status =
              String(
                f.status ||
                f.STATUS ||
                "ATIVO"
              )
                .trim()
                .toUpperCase();

            return status !== "INATIVO";
          })
          .map((f) => ({
            FUNCIONARIO_ID:
              f.funcionario_id ||
              f.FUNCIONARIO_ID ||
              f.id ||
              "",
            NOME_COMPLETO:
              f.nome_completo ||
              f.NOME_COMPLETO ||
              f.nome ||
              f.NOME ||
              "",
            EMAIL:
              f.email ||
              f.EMAIL ||
              ""
          }))
          .filter((f) =>
            String(f.FUNCIONARIO_ID || "").trim() &&
            String(f.NOME_COMPLETO || "").trim()
          );

      return res.json({
        sucesso: true,
        fonte: "API_POSTGRESQL",
        usuarios:
          usuariosR.rows.map(usuarioAdminPublicoCrm),
        perfis:
          Object.keys(PERFIS_AVANTE)
            .filter((perfil) => perfil !== "SEM_ACESSO"),
        funcionarios:
          funcionariosAtivos
      });

    } catch (erro) {
      console.error("GET /crm-usuarios:", erro);
      const status = Number(erro?.statusCode) || 500;

      return res.status(status).json({
        erro:
          status >= 500
            ? "Erro ao carregar usuários."
            : String(erro?.message || erro)
      });
    }
  }
);

router.post(
  "/crm-usuarios",
  verificarTokenCrm,
  async (req, res) => {
    const client = await db.connect();

    try {
      await exigirPermissaoUsuariosCrm(req);

      const dados =
        payloadUsuarioCrm(req.body || {});

      if (!dados.senhaTemporaria) {
        const erro = new Error(
          "Informe uma senha temporária."
        );
        erro.statusCode = 400;
        throw erro;
      }

      validarSenhaUsuarioCrm(
        dados.senhaTemporaria
      );

      await verificarDuplicidadeUsuarioCrm({
        email: dados.email,
        login: dados.login
      });

      await client.query("BEGIN");

      await client.query(
        `SELECT pg_advisory_xact_lock(
           hashtext('avante-cx:usuarios-legado:id')
         )`
      );

      const ids = await client.query(
        `SELECT usuario_id
         FROM usuarios_legado
         WHERE usuario_id IS NOT NULL`
      );

      let maior = 0;

      ids.rows.forEach((item) => {
        const m =
          String(item.usuario_id || "")
            .match(/(\d+)$/);

        if (m) {
          maior = Math.max(
            maior,
            Number(m[1] || 0)
          );
        }
      });

      const usuarioId =
        "USR" +
        String(maior + 1)
          .padStart(6, "0");

      const salt =
        gerarSaltUsuarioCrm();

      const hash =
        hashSenhaLegada(
          dados.senhaTemporaria,
          salt
        );

      const p = dados.permissoes;

      const inserido = await client.query(
        `INSERT INTO usuarios_legado (
           usuario_id,
           nome,
           email,
           login,
           senha_hash,
           senha_salt,
           perfil,
           status,
           id_funcionario,
           pode_dashboard,
           pode_clientes,
           pode_jornada,
           pode_financeiro,
           pode_produtos,
           pode_agenda,
           pode_funcionarios,
           pode_relatorios,
           pode_configuracoes,
           pode_usuarios,
           primeiro_acesso,
           data_cadastro,
           data_atualizacao
         ) VALUES (
           $1,$2,$3,$4,$5,$6,$7,$8,$9,
           $10,$11,$12,$13,$14,$15,$16,$17,$18,$19,
           TRUE,NOW(),NOW()
         )
         RETURNING *`,
        [
          usuarioId,
          dados.nome,
          dados.email,
          dados.login,
          hash,
          salt,
          dados.perfil,
          dados.status,
          dados.idFuncionario || null,
          p.PODE_DASHBOARD,
          p.PODE_CLIENTES,
          p.PODE_JORNADA,
          p.PODE_FINANCEIRO,
          p.PODE_PRODUTOS,
          true,
          p.PODE_FUNCIONARIOS,
          p.PODE_RELATORIOS,
          p.PODE_CONFIGURACOES,
          p.PODE_USUARIOS
        ]
      );

      await client.query("COMMIT");

      return res.status(201).json({
        sucesso: true,
        mensagem:
          "Usuário cadastrado com sucesso.",
        usuario:
          usuarioAdminPublicoCrm(
            inserido.rows[0]
          )
      });

    } catch (erro) {
      try {
        await client.query("ROLLBACK");
      } catch (_) {}

      console.error("POST /crm-usuarios:", erro);

      const status =
        Number(erro?.statusCode) || 500;

      return res.status(status).json({
        erro:
          status >= 500
            ? "Erro ao cadastrar usuário."
            : String(erro?.message || erro)
      });

    } finally {
      client.release();
    }
  }
);

router.patch(
  "/crm-usuarios/:usuarioId",
  verificarTokenCrm,
  async (req, res) => {
    try {
      await exigirPermissaoUsuariosCrm(req);

      const usuarioId =
        String(
          req.params.usuarioId || ""
        ).trim();

      if (!usuarioId) {
        return res.status(400).json({
          erro: "ID do usuário não informado."
        });
      }

      const atualR = await db.query(
        `SELECT *
         FROM usuarios_legado
         WHERE usuario_id=$1
         LIMIT 1`,
        [usuarioId]
      );

      if (!atualR.rows.length) {
        return res.status(404).json({
          erro: "Usuário não encontrado."
        });
      }

      const atual =
        atualR.rows[0];

      const dados =
        payloadUsuarioCrm(
          req.body || {},
          atual
        );

      await verificarDuplicidadeUsuarioCrm({
        usuarioId,
        email: dados.email,
        login: dados.login
      });

      const p =
        dados.permissoes;

      const valores = [
        dados.nome,
        dados.email,
        dados.login,
        dados.perfil,
        dados.status,
        dados.idFuncionario || null,
        p.PODE_DASHBOARD,
        p.PODE_CLIENTES,
        p.PODE_JORNADA,
        p.PODE_FINANCEIRO,
        p.PODE_PRODUTOS,
        true,
        p.PODE_FUNCIONARIOS,
        p.PODE_RELATORIOS,
        p.PODE_CONFIGURACOES,
        p.PODE_USUARIOS,
        usuarioId
      ];

      let sql =
        `UPDATE usuarios_legado
         SET
           nome=$1,
           email=$2,
           login=$3,
           perfil=$4,
           status=$5,
           id_funcionario=$6,
           pode_dashboard=$7,
           pode_clientes=$8,
           pode_jornada=$9,
           pode_financeiro=$10,
           pode_produtos=$11,
           pode_agenda=$12,
           pode_funcionarios=$13,
           pode_relatorios=$14,
           pode_configuracoes=$15,
           pode_usuarios=$16,
           data_atualizacao=NOW()`;

      if (dados.senhaTemporaria) {
        validarSenhaUsuarioCrm(
          dados.senhaTemporaria
        );

        const salt =
          gerarSaltUsuarioCrm();

        const hash =
          hashSenhaLegada(
            dados.senhaTemporaria,
            salt
          );

        valores.splice(
          valores.length - 1,
          0,
          hash,
          salt
        );

        sql +=
          `,
           senha_hash=$17,
           senha_salt=$18,
           primeiro_acesso=TRUE,
           ultima_troca_senha=NOW()
           WHERE usuario_id=$19
           RETURNING *`;

      } else {
        sql +=
          `
           WHERE usuario_id=$17
           RETURNING *`;
      }

      const atualizado =
        await db.query(
          sql,
          valores
        );

      return res.json({
        sucesso: true,
        mensagem:
          "Usuário atualizado com sucesso.",
        usuario:
          usuarioAdminPublicoCrm(
            atualizado.rows[0]
          )
      });

    } catch (erro) {
      console.error(
        "PATCH /crm-usuarios/:usuarioId:",
        erro
      );

      const status =
        Number(erro?.statusCode) || 500;

      return res.status(status).json({
        erro:
          status >= 500
            ? "Erro ao atualizar usuário."
            : String(erro?.message || erro)
      });
    }
  }
);

router.post(
  "/crm-usuarios/:usuarioId/senha-temporaria",
  verificarTokenCrm,
  async (req, res) => {
    try {
      await exigirPermissaoUsuariosCrm(req);

      const usuarioId =
        String(
          req.params.usuarioId || ""
        ).trim();

      const existe =
        await db.query(
          `SELECT usuario_id
           FROM usuarios_legado
           WHERE usuario_id=$1
           LIMIT 1`,
          [usuarioId]
        );

      if (!existe.rows.length) {
        return res.status(404).json({
          erro: "Usuário não encontrado."
        });
      }

      const senhaTemporaria =
        gerarSenhaTemporariaCrm();

      validarSenhaUsuarioCrm(
        senhaTemporaria
      );

      const salt =
        gerarSaltUsuarioCrm();

      const hash =
        hashSenhaLegada(
          senhaTemporaria,
          salt
        );

      await db.query(
        `UPDATE usuarios_legado
         SET
           senha_hash=$1,
           senha_salt=$2,
           primeiro_acesso=TRUE,
           ultima_troca_senha=NOW(),
           data_atualizacao=NOW()
         WHERE usuario_id=$3`,
        [
          hash,
          salt,
          usuarioId
        ]
      );

      return res.json({
        sucesso: true,
        mensagem:
          "Nova senha temporária gerada.",
        senhaTemporaria
      });

    } catch (erro) {
      console.error(
        "POST /crm-usuarios/:usuarioId/senha-temporaria:",
        erro
      );

      const status =
        Number(erro?.statusCode) || 500;

      return res.status(status).json({
        erro:
          status >= 500
            ? "Erro ao gerar senha temporária."
            : String(erro?.message || erro)
      });
    }
  }
);


/* ROTAS TÉCNICAS EXISTENTES - preservadas */
router.post("/login", async (req, res) => {
  try {
    const { email, senha } = req.body;
    if (!email || !senha) return res.status(400).json({ erro:"Email e senha são obrigatórios" });

    const resultado = await db.query(`
      SELECT id, nome, email, senha_hash, perfil, ativo
      FROM usuarios
      WHERE email = $1
      LIMIT 1
    `, [email]);

    if (resultado.rows.length === 0) return res.status(401).json({ erro:"Email ou senha inválidos" });
    const usuario = resultado.rows[0];
    if (!usuario.ativo) return res.status(403).json({ erro:"Usuário inativo" });

    const senhaCorreta = await bcrypt.compare(senha, usuario.senha_hash);
    if (!senhaCorreta) return res.status(401).json({ erro:"Email ou senha inválidos" });

    const token = jwt.sign({ id:usuario.id, email:usuario.email, perfil:usuario.perfil }, process.env.JWT_SECRET, { expiresIn:"8h" });

    res.json({
      mensagem:"Login realizado com sucesso",
      usuario:{ id:usuario.id, nome:usuario.nome, email:usuario.email, perfil:usuario.perfil },
      token
    });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro:"Erro ao realizar login" });
  }
});

router.get("/me", verificarToken, async (req, res) => {
  try {
    const resultado = await db.query(`
      SELECT id, nome, email, perfil, ativo, criado_em
      FROM usuarios
      WHERE id = $1
      LIMIT 1
    `, [req.usuario.id]);

    if (resultado.rows.length === 0) return res.status(404).json({ erro:"Usuário não encontrado" });
    const usuario = resultado.rows[0];
    if (!usuario.ativo) return res.status(403).json({ erro:"Usuário inativo" });
    res.json({ usuario });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro:"Erro ao buscar usuário" });
  }
});


/* ============================================================
   RELATÓRIOS CRM - Node/PostgreSQL
   Visual dinâmico + filtros de período + PDF no frontend.
   ============================================================ */

function relatoriosPeriodoCrm_(req) {
  const periodo = String(req.query.periodo || "MES_ATUAL").trim().toUpperCase();
  const hoje = new Date();
  const fim = new Date(Date.UTC(
    hoje.getUTCFullYear(),
    hoje.getUTCMonth(),
    hoje.getUTCDate(),
    23,59,59
  ));

  let inicio = null;

  if (periodo === "HOJE") {
    inicio = new Date(Date.UTC(
      hoje.getUTCFullYear(),
      hoje.getUTCMonth(),
      hoje.getUTCDate(),
      0,0,0
    ));
  } else if (periodo === "7_DIAS") {
    inicio = new Date(fim);
    inicio.setUTCDate(inicio.getUTCDate() - 6);
    inicio.setUTCHours(0,0,0,0);
  } else if (periodo === "30_DIAS") {
    inicio = new Date(fim);
    inicio.setUTCDate(inicio.getUTCDate() - 29);
    inicio.setUTCHours(0,0,0,0);
  } else if (periodo === "PERSONALIZADO") {
    const de = String(req.query.de || "").trim();
    const ate = String(req.query.ate || "").trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(de) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(ate)) {
      const erro = new Error("Informe as datas inicial e final.");
      erro.statusCode = 400;
      throw erro;
    }

    inicio = new Date(de + "T00:00:00.000Z");
    const fimCustom = new Date(ate + "T23:59:59.999Z");

    return {
      periodo,
      inicio,
      fim:fimCustom,
      label:
        new Intl.DateTimeFormat("pt-BR",{timeZone:"UTC"}).format(inicio) +
        " a " +
        new Intl.DateTimeFormat("pt-BR",{timeZone:"UTC"}).format(fimCustom)
    };
  } else {
    inicio = new Date(Date.UTC(
      hoje.getUTCFullYear(),
      hoje.getUTCMonth(),
      1,
      0,0,0
    ));
  }

  const nomes = {
    HOJE:"Hoje",
    "7_DIAS":"Últimos 7 dias",
    "30_DIAS":"Últimos 30 dias",
    MES_ATUAL:"Mês atual"
  };

  return {
    periodo: nomes[periodo] ? periodo : "MES_ATUAL",
    inicio,
    fim,
    label: nomes[periodo] || nomes.MES_ATUAL
  };
}

router.get(
  "/crm-relatorios",
  verificarTokenCrm,
  async (req, res) => {
    try {
      const usuarioR = await db.query(
        `SELECT *
         FROM usuarios_legado
         WHERE usuario_id=$1
         LIMIT 1`,
        [req.usuarioCrm.id]
      );

      if (!usuarioR.rows.length) {
        return res.status(401).json({ erro:"Usuário não encontrado." });
      }

      const usuario = usuarioR.rows[0];

      if (String(usuario.status || "").trim().toUpperCase() !== "ATIVO") {
        return res.status(403).json({ erro:"Usuário inativo." });
      }

      const permissoes = resolverPermissoes(usuario);

      if (!permissoes.PODE_RELATORIOS) {
        return res.status(403).json({
          erro:"Você não possui permissão para acessar Relatórios."
        });
      }

      const podeComercial = permissoes.PODE_CLIENTES === true;
      const podeFinanceiro = permissoes.PODE_FINANCEIRO === true;
      const periodo = relatoriosPeriodoCrm_(req);

      const params = [
        periodo.inicio.toISOString(),
        periodo.fim.toISOString()
      ];

      const numeroSeguro = async (sql,p=[]) => {
        const r = await db.query(sql,p);
        return Number(r.rows?.[0]?.total || 0);
      };

      const valorSeguro = async (sql,p=[]) => {
        const r = await db.query(sql,p);
        return Number(r.rows?.[0]?.valor || 0);
      };

      let comercial = null;
      let financeiro = null;

      if (podeComercial) {
        const [
          clientes,
          clientesAtivos,
          clientesInativos,
          leadsPeriodo,
          abertas,
          ganhas,
          perdidas,
          valorPipeline,
          valorVendas
        ] = await Promise.all([
          numeroSeguro(`SELECT COUNT(*)::int AS total FROM clientes`),

          numeroSeguro(
            `SELECT COUNT(*)::int AS total
             FROM clientes
             WHERE
               COALESCE(ativo,TRUE) <> FALSE
               AND UPPER(COALESCE(status_cliente,status,''))='ATIVO'`
          ),

          numeroSeguro(
            `SELECT COUNT(*)::int AS total
             FROM clientes
             WHERE
               COALESCE(ativo,FALSE)=FALSE
               OR UPPER(COALESCE(status_cliente,status,''))='INATIVO'`
          ),

          numeroSeguro(
            `SELECT COUNT(*)::int AS total
             FROM leads
             WHERE
               COALESCE(data_entrada,criado_em,atualizado_em)
               BETWEEN $1::timestamptz AND $2::timestamptz`,
            params
          ),

          numeroSeguro(
            `SELECT COUNT(*)::int AS total
             FROM oportunidades
             WHERE
               UPPER(COALESCE(status,''))='ABERTA'
               AND COALESCE(data_criacao,criado_em,atualizado_em)
               BETWEEN $1::timestamptz AND $2::timestamptz`,
            params
          ),

          numeroSeguro(
            `SELECT COUNT(*)::int AS total
             FROM oportunidades
             WHERE
               UPPER(COALESCE(status,'')) IN
                 ('FECHADA','FECHADO','FECHADO_GANHO','GANHA','GANHO','VENDIDO','VENDA')
               AND COALESCE(data_fechamento,data_criacao,criado_em,atualizado_em)
               BETWEEN $1::timestamptz AND $2::timestamptz`,
            params
          ),

          numeroSeguro(
            `SELECT COUNT(*)::int AS total
             FROM oportunidades
             WHERE
               UPPER(COALESCE(status,'')) IN ('PERDIDA','FECHADO_PERDIDO')
               AND COALESCE(data_fechamento,data_criacao,criado_em,atualizado_em)
               BETWEEN $1::timestamptz AND $2::timestamptz`,
            params
          ),

          valorSeguro(
            `SELECT COALESCE(SUM(COALESCE(valor,0)),0)::numeric AS valor
             FROM oportunidades
             WHERE
               UPPER(COALESCE(status,''))='ABERTA'
               AND COALESCE(data_criacao,criado_em,atualizado_em)
               BETWEEN $1::timestamptz AND $2::timestamptz`,
            params
          ),

          valorSeguro(
            `SELECT COALESCE(SUM(COALESCE(valor,0)),0)::numeric AS valor
             FROM oportunidades
             WHERE
               UPPER(COALESCE(status,'')) IN
                 ('FECHADA','FECHADO','FECHADO_GANHO','GANHA','GANHO','VENDIDO','VENDA')
               AND COALESCE(data_fechamento,data_criacao,criado_em,atualizado_em)
               BETWEEN $1::timestamptz AND $2::timestamptz`,
            params
          )
        ]);

        const finalizadas = ganhas + perdidas;

        comercial = {
          clientes,
          clientesAtivos,
          clientesInativos,
          leads:leadsPeriodo,
          oportunidadesAbertas:abertas,
          oportunidadesGanhas:ganhas,
          oportunidadesPerdidas:perdidas,
          vendas:ganhas,
          valorPipeline,
          valorVendas,
          taxaConversao:
            finalizadas > 0
              ? Number(((ganhas/finalizadas)*100).toFixed(2))
              : 0
        };
      }

      if (podeFinanceiro) {
        const [
          receitaRecebida,
          receitaPendente,
          despesasPagas,
          despesasPendentes
        ] = await Promise.all([
          valorSeguro(
            `SELECT COALESCE(SUM(
               CASE
                 WHEN UPPER(COALESCE(status,''))='PAGO'
                 THEN COALESCE(NULLIF(valor_pago,0),valor_final,valor,0)
                 ELSE COALESCE(valor_pago,0)
               END
             ),0)::numeric AS valor
             FROM contas_receber
             WHERE
               UPPER(COALESCE(status,'')) <> 'CANCELADO'
               AND COALESCE(data_pagamento,data_vencimento,data_emissao,criado_em)
               BETWEEN $1::timestamptz AND $2::timestamptz`,
            params
          ),

          valorSeguro(
            `SELECT COALESCE(SUM(
               COALESCE(
                 saldo_aberto,
                 GREATEST(
                   COALESCE(valor_final,valor,0)-COALESCE(valor_pago,0),
                   0
                 )
               )
             ),0)::numeric AS valor
             FROM contas_receber
             WHERE
               UPPER(COALESCE(status,'')) NOT IN ('PAGO','CANCELADO')
               AND COALESCE(data_vencimento,data_emissao,criado_em)
               BETWEEN $1::timestamptz AND $2::timestamptz`,
            params
          ),

          valorSeguro(
            `SELECT COALESCE(SUM(
               CASE
                 WHEN UPPER(COALESCE(status,''))='PAGO'
                 THEN COALESCE(NULLIF(valor_pago,0),valor_final,valor,0)
                 ELSE COALESCE(valor_pago,0)
               END
             ),0)::numeric AS valor
             FROM contas_pagar
             WHERE
               UPPER(COALESCE(status,'')) <> 'CANCELADO'
               AND COALESCE(data_pagamento,data_vencimento,data_emissao,criado_em)
               BETWEEN $1::timestamptz AND $2::timestamptz`,
            params
          ),

          valorSeguro(
            `SELECT COALESCE(SUM(
               GREATEST(
                 COALESCE(valor_final,valor,0)-COALESCE(valor_pago,0),
                 0
               )
             ),0)::numeric AS valor
             FROM contas_pagar
             WHERE
               UPPER(COALESCE(status,'')) NOT IN ('PAGO','CANCELADO')
               AND COALESCE(data_vencimento,data_emissao,criado_em)
               BETWEEN $1::timestamptz AND $2::timestamptz`,
            params
          )
        ]);

        financeiro = {
          receitaRecebida,
          receitaPendente,
          despesasPagas,
          despesasPendentes,
          saldoRealizado:receitaRecebida-despesasPagas
        };
      }

      return res.json({
        sucesso:true,
        fonte:"API_POSTGRESQL",
        periodo:{
          codigo:periodo.periodo,
          label:periodo.label,
          de:periodo.inicio.toISOString(),
          ate:periodo.fim.toISOString()
        },
        comercialDisponivel:podeComercial,
        financeiroDisponivel:podeFinanceiro,
        comercial,
        financeiro,

        valorPipeline:comercial?.valorPipeline ?? null,
        vendas:comercial?.vendas ?? null,
        taxaConversao:comercial?.taxaConversao ?? null,
        receitaPendente:financeiro?.receitaPendente ?? null,
        saldoRealizado:financeiro?.saldoRealizado ?? null,

        geradoPor:{
          nome:usuario.nome || "",
          email:usuario.email || "",
          perfil:usuario.perfil || ""
        },
        atualizadoEm:new Date().toISOString()
      });

    } catch (erro) {
      console.error("Erro em /crm-relatorios:",erro);

      const status = Number(erro?.statusCode) || 500;

      return res.status(status).json({
        erro:
          status >= 500
            ? "Erro ao carregar relatórios."
            : String(erro?.message || erro),
        detalhe:
          process.env.NODE_ENV === "production"
            ? undefined
            : String(erro?.message || erro)
      });
    }
  }
);

// ======================================================
// CRM FINANCEIRO - LEITURA DIRETA NODE / POSTGRESQL
// ======================================================

router.get("/crm-financeiro", verificarTokenCrm, async (req, res) => {
  try {
    const usuarioR = await db.query(
      `SELECT usuario_id,perfil,status,pode_financeiro
       FROM usuarios_legado
       WHERE usuario_id=$1
       LIMIT 1`,
      [req.usuarioCrm.id]
    );

    if (!usuarioR.rows.length) {
      return res.status(401).json({
        autenticado:false,
        erro:"Usurio no encontrado."
      });
    }

    const usuario = usuarioR.rows[0];
    const perfil = String(usuario.perfil || "").trim().toUpperCase();
    const permitido =
      boolSistema(usuario.pode_financeiro) ||
      ["ADMINISTRADOR","GESTOR"].includes(perfil);

    if (!permitido) {
      return res.status(403).json({
        erro:"Voc no possui permisso para acessar o Financeiro."
      });
    }

    const [receberR,pagarR,fluxoR,bancosR,clientesR] = await Promise.all([
      db.query(
        `SELECT *
         FROM contas_receber
         ORDER BY data_vencimento ASC NULLS LAST, id DESC`
      ),
      db.query(
        `SELECT *
         FROM contas_pagar
         ORDER BY data_vencimento ASC NULLS LAST, id DESC`
      ),
      db.query(
        `SELECT *
         FROM fluxo_caixa
         ORDER BY data DESC NULLS LAST, id DESC`
      ),
      db.query(
        `SELECT *
         FROM bancos_financeiro
         ORDER BY nome ASC NULLS LAST, id ASC`
      ),
      db.query(
        `SELECT id_cliente,nome_completo,email,telefone,status_cliente,ativo
         FROM clientes
         WHERE COALESCE(ativo,TRUE)=TRUE
         ORDER BY nome_completo ASC`
      )
    ]);

    const num = v => Number(v || 0) || 0;
    const statusAtivo = s =>
      String(s || "").trim().toUpperCase() !== "CANCELADO";

    const recebido = receberR.rows.reduce(
      (s,x) => s + num(x.valor_pago),
      0
    );

    const aReceber = receberR.rows
      .filter(x => statusAtivo(x.status))
      .reduce(
        (s,x) => s + num(
          x.saldo_aberto !== null && x.saldo_aberto !== undefined
            ? x.saldo_aberto
            : Math.max(0, num(x.valor_final || x.valor) - num(x.valor_pago))
        ),
        0
      );

    const pago = pagarR.rows.reduce(
      (s,x) => s + num(x.valor_pago),
      0
    );

    const aPagar = pagarR.rows
      .filter(x => statusAtivo(x.status))
      .reduce(
        (s,x) => s + num(
          x.saldo_aberto !== null && x.saldo_aberto !== undefined
            ? x.saldo_aberto
            : Math.max(0, num(x.valor_final || x.valor) - num(x.valor_pago))
        ),
        0
      );

    res.json({
      sucesso:true,
      financeiro:{
        receber:receberR.rows,
        pagar:pagarR.rows,
        fluxo:fluxoR.rows,
        bancos:bancosR.rows,
        clientes:clientesR.rows,
        resumo:{
          recebido,
          aReceber,
          pago,
          aPagar,
          saldoRealizado:recebido - pago
        },
        relatorios:{
          recebido,
          aReceber,
          pago,
          aPagar,
          saldoRealizado:recebido - pago
        },
        opcoes:{
          tiposConta:[
            "CONTA_CORRENTE","POUPANCA","CONTA_DIGITAL",
            "CARTEIRA","CAIXA","INVESTIMENTO","OUTRO"
          ],
          formasPagamento:[
            "PIX","DINHEIRO","CARTAO_CREDITO","CARTAO_DEBITO",
            "BOLETO","TRANSFERENCIA","DEBITO_AUTOMATICO",
            "CHEQUE","OUTRO"
          ],
          frequencias:[
            "MENSAL","QUINZENAL","SEMANAL",
            "TRIMESTRAL","SEMESTRAL","ANUAL"
          ]
        }
      }
    });

  } catch (erro) {
    console.error("GET /auth/crm-financeiro:", erro);
    res.status(500).json({
      erro:"Erro ao carregar Financeiro.",
      detalhe:erro?.message || null
    });
  }
});


module.exports = router;
