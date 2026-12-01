# Relatório de participação e desempenho por turma

Data: 2026-11-30. Issue #22. T11.2 e T11.4.

Somente o professor dono do curso consulta os agregados da turma. O relatório identifica o total de estudantes matriculados, quantos participaram em pelo menos uma aula elegível ou enviaram pelo menos uma tentativa em avaliação publicada do curso, quantos atingiram 100% das aulas elegíveis e o total de tentativas em avaliações publicadas. Conta o histórico do curso dos atuais matriculados. Aulas elegíveis e percentuais seguem o relatório de progresso. Em uma turma vazia, os indicadores são zero.

O professor pode selecionar uma avaliação do mesmo curso, publicada ou em rascunho, para ver respostas corrigidas, acertos e percentual por questão e tema. O cálculo segue o relatório por questão de D15, filtrado para os matriculados. O tema do simulado tem prioridade sobre a classificação atual da questão. Questões sem tema ficam em “Sem tema”. O percentual por tema é calculado sobre as somas de respostas e acertos, arredondado como no relatório por questão.

`GET /api/v1/turmas/:id/indicadores` fornece os totais e `GET /api/v1/turmas/:id/avaliacoes/:avaliacaoId/desempenho` fornece os agregados da avaliação. Avaliação de outro curso retorna 404. Visitantes recebem 401 e qualquer outro papel ou professor recebe 403 nas rotas de turma. Os relatórios originais mantêm seus contratos. Os testes cobrem turma vazia, exclusão de não matriculados, tema congelado e isolamento.
