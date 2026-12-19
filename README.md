# Smart Cash Web — Painel Administrativo Banco Smart

Aplicação web administrativa em **Angular 21 (Standalone + Signals + Zoneless)**, **Tailwind CSS v4** e **Angular Material (Material 3)** para a **Plataforma Digital de Crédito Consignado ao FAE do Banco Smart**, integrada **100% directamente ao `smart_cash_api` (sem mocks)** e com identidade visual White Label partilhada com `smart_cash_mobile`.

## Integração Directa com Microsserviços (`smart-gateway` :8080)

Todos os ecrãs consomem directamente a API REST/JSON do Banco Smart:

| Módulo Web | Endpoints Reais Consumidos | Microsserviço |
| :--- | :--- | :--- |
| **Autenticação** | `POST /api/v1/agents/login` · Validação `Bearer JWT` / `X-Actor-Role` em `/api/v1/credits` | `smart-gateway` / `smart-auth` |
| **Consulta FAE (SCVD) & Simulador** | `GET /api/v1/identity/fae/{nuit}` · `GET /api/v1/identity/scvd/fixations/{nuit}` · `POST /api/v1/simulations` | `smart-auth` / `smart-credit` |
| **Créditos, GED & AML/KYC** | `GET/POST /api/v1/credits` · `PATCH /api/v1/credits/{id}/confirm-physical-guarantee` · `GET /api/v1/documents/{id}` · `POST /api/v1/documents/upload` · `GET /api/v1/compliance/aml-kyc/{nuit}` | `smart-credit` |
| **Agentes de Suporte (TTL)** | `GET/POST /api/v1/agents` · `PATCH /api/v1/agents/{agentCode}/revoke` | `smart-auth` |
| **Desembolsos Multi-Canal** | `GET/POST /api/v1/disbursements` (com `Idempotency-Key` e bloqueio de titularidade NUIT) | `smart-payments` |
| **Aprovação Web Segura (`/aprovacao/:token`)** | `POST /api/v1/web-approval/{token}/verify-biometrics` (câmara frontal/foto) · `/request-otp` · `/confirm-otp` | `smart-credit` |
| **Auditoria Imutável SHA-256** | `GET /api/v1/audit/logs` · `GET /api/v1/audit/verify-integrity` · `GET /api/v1/audit/export/csv` | `smart-payments` |
| **Taxas & Gateway** | `PUT /api/v1/simulations/rates` + configuração do endpoint do Gateway e White Label | `smart-credit` |

## Perfis RBAC Alinhados ao Backend (`RbacHelper`)

- **`ROLE_ADMIN`**: acesso total ao Backoffice (Dashboard, SCVD, Créditos/GED/AML, Garantias Físicas, Agentes TTL, Desembolsos, Auditoria SHA-256 e Taxas).
- **`ROLE_SUPPORT_AGENT`**: login real via contrato TTL + Device Binding (`POST /api/v1/agents/login`), consulta SCVD, simulação, envio documental ao GED e submissão de pedidos assistidos.
- **`ROLE_FAE`**: consulta SCVD, simulação e fluxo de aprovação segura `/aprovacao/:token`.

## Executar

1. Subir os microsserviços do `smart_cash_api` (Eureka `:8761`, `smart-auth`, `smart-credit`, `smart-payments`, `smart-gateway :8080`).
2. Iniciar o painel Angular:

```powershell
npm install
npm start
```

A aplicação fica disponível em `http://localhost:4200` (apontada por defeito a `http://localhost:8080/api/v1`, configurável no ecrã de login e em **Taxas & Gateway**).

## Compilar e Testar

```powershell
npm run build
npm test -- --watch=false
```
