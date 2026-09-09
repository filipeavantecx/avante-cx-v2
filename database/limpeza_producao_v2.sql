-- ============================================================
-- AVANTE CX v2.0
-- LIMPEZA DE DADOS DE TESTE + FINANCEIRO OPERACIONAL ZERADO
-- Banco Inter: integração/configuração PRESERVADAS
--
-- IMPORTANTE:
-- 1) Execute somente no PostgreSQL usado pelo AVANTE CX v2.0.
-- 2) O script NÃO altera bancos_financeiro, config_sistema,
--    credenciais, certificados, webhooks ou variáveis do Banco Inter.
-- 3) O financeiro operacional fica zerado:
--    contas_receber, contas_pagar, fluxo_caixa e comissoes.
-- 4) Clientes reais são preservados. Só registros com TEST ou TESTE
--    nos campos identificadores abaixo são removidos.
-- ============================================================

BEGIN;

-- Evita duas limpezas simultâneas.
SELECT pg_advisory_xact_lock(hashtext('AVANTE_CX_V2_LIMPEZA_20260908'));

-- ------------------------------------------------------------
-- 0. AUDITORIA ANTES DA LIMPEZA
-- ------------------------------------------------------------
DO $$
DECLARE
  qtd_clientes integer := 0;
  qtd_usuarios integer := 0;
  qtd_produtos integer := 0;
  qtd_receber integer := 0;
  qtd_pagar integer := 0;
  qtd_fluxo integer := 0;
  qtd_comissoes integer := 0;
BEGIN
  IF to_regclass('public.clientes') IS NOT NULL THEN
    EXECUTE $q$
      SELECT COUNT(*)
      FROM clientes c
      WHERE
        COALESCE(c.nome_completo,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
        OR COALESCE(c.nome_fantasia,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
        OR COALESCE(c.razao_social,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
        OR COALESCE(c.email,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
    $q$ INTO qtd_clientes;
  END IF;

  IF to_regclass('public.usuarios_legado') IS NOT NULL THEN
    EXECUTE $q$
      SELECT COUNT(*)
      FROM usuarios_legado u
      WHERE
        COALESCE(u.nome,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
        OR COALESCE(u.email,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
        OR COALESCE(u.login,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
    $q$ INTO qtd_usuarios;
  END IF;

  IF to_regclass('public.produtos') IS NOT NULL THEN
    EXECUTE $q$
      SELECT COUNT(*)
      FROM produtos p
      WHERE
        COALESCE(p.nome,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
        OR COALESCE(p.descricao,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
    $q$ INTO qtd_produtos;
  END IF;

  IF to_regclass('public.contas_receber') IS NOT NULL THEN
    EXECUTE 'SELECT COUNT(*) FROM contas_receber' INTO qtd_receber;
  END IF;

  IF to_regclass('public.contas_pagar') IS NOT NULL THEN
    EXECUTE 'SELECT COUNT(*) FROM contas_pagar' INTO qtd_pagar;
  END IF;

  IF to_regclass('public.fluxo_caixa') IS NOT NULL THEN
    EXECUTE 'SELECT COUNT(*) FROM fluxo_caixa' INTO qtd_fluxo;
  END IF;

  IF to_regclass('public.comissoes') IS NOT NULL THEN
    EXECUTE 'SELECT COUNT(*) FROM comissoes' INTO qtd_comissoes;
  END IF;

  RAISE NOTICE 'Pré-limpeza -> clientes teste: %, usuários teste: %, produtos teste: %, receber: %, pagar: %, fluxo: %, comissões: %',
    qtd_clientes, qtd_usuarios, qtd_produtos, qtd_receber, qtd_pagar, qtd_fluxo, qtd_comissoes;
END $$;

-- ------------------------------------------------------------
-- 1. IDENTIFICAR CLIENTES DE TESTE
-- ------------------------------------------------------------
CREATE TEMP TABLE _avante_clientes_teste ON COMMIT DROP AS
SELECT
  COALESCE(c.id_cliente::text, c.id::text) AS chave_cliente
FROM clientes c
WHERE
  COALESCE(c.nome_completo,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
  OR COALESCE(c.nome_fantasia,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
  OR COALESCE(c.razao_social,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
  OR COALESCE(c.email,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)';

-- Limpa vínculos auxiliares dos clientes de teste quando as tabelas existem.
DO $$
BEGIN
  IF to_regclass('public.clientes_historico') IS NOT NULL THEN
    EXECUTE $q$
      DELETE FROM clientes_historico h
      WHERE COALESCE(h.id_cliente::text,'') IN
            (SELECT chave_cliente FROM _avante_clientes_teste)
    $q$;
  END IF;

  IF to_regclass('public.clientes_documentos') IS NOT NULL THEN
    EXECUTE $q$
      DELETE FROM clientes_documentos d
      WHERE COALESCE(d.id_cliente::text,'') IN
            (SELECT chave_cliente FROM _avante_clientes_teste)
    $q$;
  END IF;

  IF to_regclass('public.jornada') IS NOT NULL THEN
    EXECUTE $q$
      DELETE FROM jornada j
      WHERE COALESCE(j.id_cliente::text,'') IN
            (SELECT chave_cliente FROM _avante_clientes_teste)
    $q$;
  END IF;

  IF to_regclass('public.metas') IS NOT NULL THEN
    EXECUTE $q$
      DELETE FROM metas m
      WHERE COALESCE(m.id_cliente::text,'') IN
            (SELECT chave_cliente FROM _avante_clientes_teste)
    $q$;
  END IF;

  IF to_regclass('public.atividades') IS NOT NULL THEN
    EXECUTE $q$
      DELETE FROM atividades a
      WHERE COALESCE(a.id_cliente::text,'') IN
            (SELECT chave_cliente FROM _avante_clientes_teste)
    $q$;
  END IF;

  IF to_regclass('public.sessoes') IS NOT NULL THEN
    EXECUTE $q$
      DELETE FROM sessoes s
      WHERE COALESCE(s.id_cliente::text,'') IN
            (SELECT chave_cliente FROM _avante_clientes_teste)
    $q$;
  END IF;

  IF to_regclass('public.agenda') IS NOT NULL THEN
    EXECUTE $q$
      DELETE FROM agenda a
      WHERE COALESCE(a.id_cliente::text,'') IN
            (SELECT chave_cliente FROM _avante_clientes_teste)
    $q$;
  END IF;
END $$;

-- Remove somente clientes identificados como TEST/TESTE.
DELETE FROM clientes c
WHERE COALESCE(c.id_cliente::text, c.id::text) IN
      (SELECT chave_cliente FROM _avante_clientes_teste);

-- ------------------------------------------------------------
-- 2. USUÁRIOS DE TESTE
-- ------------------------------------------------------------
-- Não toca nos demais usuários.
DELETE FROM usuarios_legado u
WHERE
  COALESCE(u.nome,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
  OR COALESCE(u.email,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
  OR COALESCE(u.login,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)';

-- ------------------------------------------------------------
-- 3. PRODUTOS / SERVIÇOS DE TESTE
-- ------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.produtos') IS NOT NULL THEN
    EXECUTE $q$
      DELETE FROM produtos p
      WHERE
        COALESCE(p.nome,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
        OR COALESCE(p.descricao,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
    $q$;
  END IF;

  -- Caso o catálogo use também PLANOS, remove apenas planos explicitamente de teste.
  IF to_regclass('public.planos') IS NOT NULL THEN
    EXECUTE $q$
      DELETE FROM planos p
      WHERE
        COALESCE(p.nome,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
        OR COALESCE(p.descricao,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
    $q$;
  END IF;
END $$;

-- ------------------------------------------------------------
-- 4. FINANCEIRO OPERACIONAL = ZERO
-- ------------------------------------------------------------
-- IMPORTANTE:
-- NÃO apagar bancos_financeiro.
-- NÃO alterar config_sistema.
-- NÃO alterar credenciais/certificados/webhooks Banco Inter.
-- NÃO alterar código/rotas /financeiro/inter/*.

-- Ordem escolhida para reduzir risco de referências entre lançamentos.
DO $$
BEGIN
  IF to_regclass('public.comissoes') IS NOT NULL THEN
    EXECUTE 'DELETE FROM comissoes';
  END IF;

  IF to_regclass('public.fluxo_caixa') IS NOT NULL THEN
    EXECUTE 'DELETE FROM fluxo_caixa';
  END IF;

  IF to_regclass('public.contas_pagar') IS NOT NULL THEN
    EXECUTE 'DELETE FROM contas_pagar';
  END IF;

  IF to_regclass('public.contas_receber') IS NOT NULL THEN
    EXECUTE 'DELETE FROM contas_receber';
  END IF;
END $$;

-- ------------------------------------------------------------
-- 5. VALIDAÇÃO FINAL
-- ------------------------------------------------------------
DO $$
DECLARE
  clientes_teste integer := 0;
  usuarios_teste integer := 0;
  produtos_teste integer := 0;
  receber integer := 0;
  pagar integer := 0;
  fluxo integer := 0;
  comissoes_qtd integer := 0;
  bancos integer := 0;
BEGIN
  IF to_regclass('public.clientes') IS NOT NULL THEN
    EXECUTE $q$
      SELECT COUNT(*) FROM clientes c
      WHERE
        COALESCE(c.nome_completo,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
        OR COALESCE(c.nome_fantasia,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
        OR COALESCE(c.razao_social,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
        OR COALESCE(c.email,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
    $q$ INTO clientes_teste;
  END IF;

  IF to_regclass('public.usuarios_legado') IS NOT NULL THEN
    EXECUTE $q$
      SELECT COUNT(*) FROM usuarios_legado u
      WHERE
        COALESCE(u.nome,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
        OR COALESCE(u.email,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
        OR COALESCE(u.login,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
    $q$ INTO usuarios_teste;
  END IF;

  IF to_regclass('public.produtos') IS NOT NULL THEN
    EXECUTE $q$
      SELECT COUNT(*) FROM produtos p
      WHERE
        COALESCE(p.nome,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
        OR COALESCE(p.descricao,'') ~* '(^|[^a-z])(test|teste)([^a-z]|$)'
    $q$ INTO produtos_teste;
  END IF;

  IF to_regclass('public.contas_receber') IS NOT NULL THEN
    EXECUTE 'SELECT COUNT(*) FROM contas_receber' INTO receber;
  END IF;
  IF to_regclass('public.contas_pagar') IS NOT NULL THEN
    EXECUTE 'SELECT COUNT(*) FROM contas_pagar' INTO pagar;
  END IF;
  IF to_regclass('public.fluxo_caixa') IS NOT NULL THEN
    EXECUTE 'SELECT COUNT(*) FROM fluxo_caixa' INTO fluxo;
  END IF;
  IF to_regclass('public.comissoes') IS NOT NULL THEN
    EXECUTE 'SELECT COUNT(*) FROM comissoes' INTO comissoes_qtd;
  END IF;
  IF to_regclass('public.bancos_financeiro') IS NOT NULL THEN
    EXECUTE 'SELECT COUNT(*) FROM bancos_financeiro' INTO bancos;
  END IF;

  IF clientes_teste <> 0 OR usuarios_teste <> 0 OR produtos_teste <> 0
     OR receber <> 0 OR pagar <> 0 OR fluxo <> 0 OR comissoes_qtd <> 0 THEN
    RAISE EXCEPTION
      'Validação falhou. clientes_teste=%, usuarios_teste=%, produtos_teste=%, receber=%, pagar=%, fluxo=%, comissoes=%',
      clientes_teste, usuarios_teste, produtos_teste, receber, pagar, fluxo, comissoes_qtd;
  END IF;

  RAISE NOTICE 'LIMPEZA OK. Clientes reais preservados. Financeiro operacional zerado. Bancos/configuração preservados: % registro(s) em bancos_financeiro.', bancos;
END $$;

COMMIT;

-- Pós-checagem recomendada:
-- SELECT COUNT(*) FROM clientes;
-- SELECT COUNT(*) FROM usuarios_legado;
-- SELECT COUNT(*) FROM produtos;
-- SELECT COUNT(*) FROM contas_receber; -- esperado 0
-- SELECT COUNT(*) FROM contas_pagar;   -- esperado 0
-- SELECT COUNT(*) FROM fluxo_caixa;    -- esperado 0
-- SELECT COUNT(*) FROM comissoes;      -- esperado 0
-- SELECT * FROM bancos_financeiro;     -- DEVE CONTINUAR EXISTINDO
