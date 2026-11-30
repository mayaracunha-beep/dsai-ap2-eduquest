# Busca e filtros do catálogo

Data: 2026-11-30. Issue #13. Extensão de D3, T2.4.

A busca filtra pelo título do curso. Cada palavra separada por espaço precisa ocorrer no título, em qualquer ordem, sem distinguir caixa ou acentos. Espaços nas extremidades e espaços repetidos são ignorados. Consulta vazia exibe todos os resultados dos demais filtros.

Professores e administradores podem filtrar por publicação. Professores podem limitar aos próprios cursos. Os filtros combinam com a busca e mantêm a ordem original. Alunos têm apenas a busca, pois veem cursos publicados. A interface usa a lista autorizada pela API existente, sem ampliar as permissões de leitura.

O catálogo distingue a ausência de cursos da ausência de resultados para os critérios selecionados. Um controle limpa a busca e os filtros de publicação e autoria juntos. Os testes verificam caixa, acentos, combinação e restauração dos resultados.
