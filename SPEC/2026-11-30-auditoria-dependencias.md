# Atualização das ferramentas de teste

Data: 2026-11-30. Issue #24.

Atualizar a ferramenta de testes e seu lockfile para remover os alertas críticos de desenvolvimento apontados pelo npm audit. Preservar os comandos npm da suíte, Node 24, PostgreSQL isolado, relatórios do CI e dependências de execução.

Validar instalação reproduzível, Prisma Client, typecheck, suite completa e build. Registrar a diferença de alertas entre o conjunto completo e as dependências de produção, sem expor segredos.
