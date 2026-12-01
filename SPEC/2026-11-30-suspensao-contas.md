# Suspensão de contas e histórico administrativo

Data: 2026-11-30. Issue #23. Recorte de T13.2 e T13.3.

O administrador consulta uma conta pelo e-mail exato, vê seu estado e pode suspender ou reativar contas de professor e estudante. Contas de administrador não podem ser suspensas pelo painel. Cada mudança exige motivo entre 3 e 300 caracteres após remover espaços nas pontas. O acesso exige sessão ativa de administrador.

A suspensão impede novos logins e revoga sessões ativas. A reativação permite novo login e conserva a revogação das sessões anteriores. Papéis, credenciais e conteúdo permanecem associados às contas. A operação é atômica: muda o estado, revoga sessões quando necessário e grava uma linha de auditoria com ator, conta afetada, estado, motivo e data. Repetir o mesmo estado não acrescenta evento. O histórico mostra até 50 mudanças, das mais recentes para as mais antigas.

O painel de Administração oferece busca por e-mail, ação e histórico. As rotas `GET /api/v1/admin/contas?email=...` e `PUT /api/v1/admin/contas/:id/suspensao` expõem apenas os dados administrativos necessários. Testar acesso indevido, proteção de contas administrativas, revogação, reativação e idempotência.
