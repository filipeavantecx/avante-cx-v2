const express = require("express");
const cors = require("cors");
const authRoutes = require("./src/routes/auth");
const clientesRoutes = require("./src/routes/clientes");
const contratosRoutes = require("./src/routes/contratos");
const crmRoutes = require("./src/routes/crm");
const comercialRoutes = require("./src/routes/comercial");
const financeiroRoutes = require("./src/routes/financeiro");
const financeiroComplementarRoutes =
  require("./src/routes/financeiroComplementar");
const relacionamentoRoutes =
  require("./src/routes/relacionamento");
const administrativoRoutes =
  require("./src/routes/administrativo");
const agendaWebRoutes = require("./src/routes/agendaWeb");

const app = express();

app.disable("x-powered-by");

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );
  next();
});

// Mantido permissivo nesta versão porque o frontend ainda roda no Apps Script.
// As rotas de negócio continuam protegidas por JWT/permissões.
// Na versão 2.0, restringir para o domínio próprio do frontend.
app.use(cors());

app.use(express.json({
  limit: "1mb"
}));

app.get("/", (req, res) => {
  res.json({
    sistema: "AVANTE CX",
    api: "online",
    versao: "2.0.0"
  });
});

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    sistema: "AVANTE CX"
  });
});

const PORT = process.env.PORT || 3000;


// AUTH PRIMEIRO
app.use("/auth", authRoutes);

// ROTAS PROTEGIDAS
app.use("/clientes", clientesRoutes);
app.use("/contratos", contratosRoutes);

// AGENDA WEB CRM - antes dos routers genéricos
app.use("/crm-agenda", agendaWebRoutes);

// CRM
app.use("/", crmRoutes);
app.use("/", comercialRoutes);
app.use("/", financeiroRoutes);
app.use("/", financeiroComplementarRoutes);
app.use("/", relacionamentoRoutes);

// ADMINISTRATIVO
app.use("/", administrativoRoutes);

app.listen(PORT, () => {
  console.log(`AVANTE CX API rodando na porta ${PORT}`);
});