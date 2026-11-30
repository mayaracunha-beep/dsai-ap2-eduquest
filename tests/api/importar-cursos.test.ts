import { readFile } from 'node:fs/promises'
import { afterEach, expect, it } from 'vitest'
import { importarCursosTecnologia } from '../../prisma/importar-cursos-tecnologia'
import fundamentos from '../../prisma/cursos-fundamentos.json'
import { prisma } from '../../src/server/prisma'
import { criarUsuarioComSessao } from '../utilidades/aplicacao'

const contasDoTeste: string[] = []
afterEach(async () => {
  await prisma.usuario.deleteMany({ where: { id: { in: contasDoTeste.splice(0) } } })
})

it('importa aulas, PDFs, exercícios e provas separados e preserva alterações e tentativas', async () => {
  const [professor, estudante] = await Promise.all([
    criarUsuarioComSessao('professor'), criarUsuarioComSessao('estudante'),
  ])
  contasDoTeste.push(professor.id, estudante.id)
  const { email } = await prisma.usuario.findUniqueOrThrow({ where: { id: professor.id }, select: { email: true } })
  await expect(importarCursosTecnologia(undefined)).rejects.toThrow('Informe o e-mail')
  const primeira = await importarCursosTecnologia(email)
  expect(primeira.criados).toHaveLength(6)
  expect(primeira.avaliacoes).toHaveLength(6)

  for (const curso of fundamentos) {
    const registro = await prisma.curso.findFirstOrThrow({
      where: { titulo: curso.titulo, dono_id: professor.id },
      include: {
        avaliacoes: { include: { questoes: { include: { questao: { include: { alternativas: true } } } } } },
        modulos: { include: { aulas: { include: { arquivos: true } }, questoes: true } },
      },
    })
    const [modulo] = registro.modulos
    expect(modulo.aulas).toHaveLength(2)
    expect(modulo.questoes.filter((item) => item.publicado)).toHaveLength(2)
    const [avaliacao] = registro.avaliacoes
    expect(avaliacao.questoes).toHaveLength(5)
    expect(avaliacao.questoes.every((item) => !item.questao.publicado)).toBe(true)
    const [pdf] = modulo.aulas.flatMap((aula) => aula.arquivos)
    const download = await estudante.agente.get(`/api/v1/arquivos/${pdf.id}`).expect(200)
    expect(download.headers['content-type']).toContain('application/pdf')
    expect(Buffer.from(pdf.conteudo)).toEqual(await readFile(`prisma/materiais/${curso.slug}.pdf`))
    const respostas = avaliacao.questoes.map((item) => ({
      questaoId: item.questao_id,
      resposta: { alternativas: item.questao.alternativas.filter((alternativa) => alternativa.correta).map(({ id }) => id) },
    }))
    const tentativa = await estudante.agente.post(`/api/v1/avaliacoes/${avaliacao.id}/tentativas`)
      .send({ respostas }).expect(201)
    expect(tentativa.body.nota).toBe(10)
    await professor.agente.patch(`/api/v1/cursos/${registro.id}`).send({ titulo: `${curso.titulo} revisado` }).expect(200)
    expect(await importarCursosTecnologia(email)).toEqual({ criados: [], avaliacoes: [] })
    expect((await prisma.curso.findUniqueOrThrow({ where: { id: registro.id } })).titulo).toBe(`${curso.titulo} revisado`)
    expect(await prisma.avaliacao.count({ where: { curso_id: registro.id } })).toBe(1)
    const salva = await prisma.tentativaAvaliacao.findUniqueOrThrow({ where: { id: tentativa.body.tentativaId } })
    expect(salva.nota?.toNumber()).toBe(10)
  }
}, 20000)
