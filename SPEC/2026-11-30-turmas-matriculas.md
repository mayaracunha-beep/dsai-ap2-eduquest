# Turmas e matrículas

Data: 2026-11-30. Issue #12. Entrega parcial de T11.2.

Turma é um grupo pedagógico de um curso existente. Este recorte estende a SPEC D3 com agrupamento interno e preserva as regras de publicação e acesso ao catálogo. As matrículas referenciam as contas de estudantes existentes.

Somente o professor dono do curso pode listar turmas, criar uma turma com nome de 1 a 120 caracteres após remoção de espaços nas pontas, matricular pelo e-mail exato da conta (sem espaços nas pontas) e consultar o relatório. O visitante recebe 401 e os demais papéis ou professores recebem 403. Recurso inexistente retorna 404. Um e-mail sem conta de estudante elegível recebe 404. A combinação de turma e estudante é única e um pedido repetido retorna 409, inclusive sob concorrência.

No curso, a seção Turmas permite criar, selecionar e matricular. O relatório de turma inclui todos os matriculados que são estudantes e mostra aulas concluídas, total de aulas publicadas em módulos publicados e percentual inteiro truncado. Usa as conclusões do curso, inclusive as anteriores à matrícula. Estudantes sem conclusões e cursos sem aulas elegíveis exibem 0%. Uma turma sem matrículas exibe uma mensagem de lista vazia. O relatório por curso permanece disponível com o contrato original.

Os endpoints são GET e POST em `/cursos/:id/turmas`, POST em `/turmas/:id/matriculas` e GET em `/turmas/:id/relatorio-progresso`, sob `/api/v1`.
