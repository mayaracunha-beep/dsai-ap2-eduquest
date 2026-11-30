import 'dotenv/config'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Prisma } from '@prisma/client'
import { prisma } from '../src/server/prisma'
import { avaliacoesTecnologia } from './avaliacoes-tecnologia'
import cursos from './cursos-tecnologia.json'
import fundamentos from './cursos-fundamentos.json'

const catalogo = [
  ...cursos.map((curso) => ({ ...curso, avaliacao: avaliacoesTecnologia[curso.slug], exercicios: [] })),
  ...fundamentos,
]

function idDoCatalogo(chave: string): string {
  const hex = createHash('sha256').update(`eduquest:cursos-tecnologia:${chave}`).digest('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

async function criarQuestao(
  tx: Prisma.TransactionClient, moduloId: string, chave: string,
  questao: { enunciado: string; alternativas: string[]; correta: number }, publicado: boolean
) {
  const id = idDoCatalogo(chave)
  await tx.questao.create({
    data: {
      id, modulo_id: moduloId, tipo: 'multipla_escolha', enunciado: questao.enunciado, publicado,
      alternativas: {
        create: questao.alternativas.map((texto, indice) => ({
          id: idDoCatalogo(`${id}:alternativa:${indice + 1}`),
          texto,
          posicao: indice,
          correta: indice === questao.correta,
        })),
      },
    },
  })
  return id
}

export async function importarCursosTecnologia(email: string | undefined) {
  if (!email?.trim()) throw new Error('Informe o e-mail de um professor existente.')
  const professor = await prisma.usuario.findUnique({ where: { email: email.trim().toLowerCase() } })
  if (professor?.papel !== 'professor') throw new Error('Conta de professor não encontrada.')

  const materiais = await Promise.all(catalogo.map(async (curso) => {
    const nome = `${curso.slug}.pdf`
    return { ...curso, nome, pdf: await readFile(join(__dirname, 'materiais', nome)) }
  }))

  return prisma.$transaction(async (tx) => {
    const criados: string[] = []
    const avaliacoes: string[] = []
    for (const curso of materiais) {
      const cursoId = idDoCatalogo(curso.slug)
      const moduloId = idDoCatalogo(`${curso.slug}:modulo`)
      const arquivoId = idDoCatalogo(`${curso.slug}:pdf`)
      const insercao = await tx.curso.createMany({
        data: { id: cursoId, titulo: curso.titulo, publicado: true, dono_id: professor.id },
        skipDuplicates: true,
      })
      const inicio = Date.now()
      if (insercao.count > 0) {
        await tx.modulo.create({
          data: {
            id: moduloId,
            curso_id: cursoId,
            titulo: curso.modulo,
            publicado: true,
            aulas: {
              create: curso.aulas.map(([titulo, texto], indice) => {
                const chaveAula = `${curso.slug}:aula:${indice + 1}`
                return {
                  id: idDoCatalogo(chaveAula),
                  titulo,
                  publicado: true,
                  criado_em: new Date(inicio + indice),
                  arquivos: indice === 0 ? {
                    create: { id: arquivoId, nome: curso.nome, mime: 'application/pdf',
                      tamanho: curso.pdf.length, conteudo: Uint8Array.from(curso.pdf) },
                  } : undefined,
                  conteudos: {
                    create: [
                      {
                        id: idDoCatalogo(`${chaveAula}:texto`),
                        tipo: 'texto' as const,
                        posicao: 0,
                        dados: { texto: indice === 0 ? texto : `${texto}\n\nPrática: ${curso.exercicio}` },
                      },
                      ...(indice === 0 ? [{
                        id: idDoCatalogo(`${chaveAula}:anexo`),
                        tipo: 'material_anexo' as const,
                        posicao: 1,
                        dados: { arquivoId, nome: curso.nome, mime: 'application/pdf', tamanho: curso.pdf.length },
                      }] : []),
                    ],
                  },
                }
              }),
            },
          },
        })
        for (const [posicao, questao] of curso.exercicios.entries()) {
          await criarQuestao(tx, moduloId, `${curso.slug}:exercicio:${posicao + 1}`, questao, true)
        }
        criados.push(curso.titulo)
      } else {
        // Completa apenas o bloco legado criado pelo importador com referência sem metadados.
        const arquivo = await tx.arquivo.findUnique({
          where: { id: arquivoId },
          select: { nome: true, mime: true, tamanho: true },
        })
        if (arquivo) {
          await tx.conteudoAula.updateMany({
            where: {
              id: idDoCatalogo(`${curso.slug}:aula:1:anexo`),
              tipo: 'material_anexo',
              dados: { equals: { arquivoId } },
            },
            data: { dados: { arquivoId, ...arquivo } },
          })
        }
      }

      const avaliacaoId = idDoCatalogo(`${curso.slug}:avaliacao-final`)
      const fechaEm = new Date(inicio)
      fechaEm.setUTCFullYear(fechaEm.getUTCFullYear() + 5)
      const avaliacao = await tx.avaliacao.createMany({
        data: {
          id: avaliacaoId,
          curso_id: cursoId,
          titulo: 'Avaliação final',
          tentativas_max: 2,
          abre_em: new Date(inicio),
          fecha_em: fechaEm,
          publicado: true,
        },
        skipDuplicates: true,
      })
      if (avaliacao.count === 0) continue

      for (const [posicao, questao] of curso.avaliacao.entries()) {
        const questaoId = await criarQuestao(
          tx, moduloId, `${curso.slug}:avaliacao-final:${posicao + 1}`, questao, curso.exercicios.length === 0
        )
        await tx.avaliacaoQuestao.create({
          data: { avaliacao_id: avaliacaoId, questao_id: questaoId, peso: 1, posicao },
        })
      }
      avaliacoes.push(curso.titulo)
    }
    return { criados, avaliacoes }
  })
}

if (require.main === module) {
  importarCursosTecnologia(process.argv[2])
    .then(({ criados, avaliacoes }) => {
      console.log(criados.length > 0 ? `Cursos importados: ${criados.join(', ')}` : 'Os cursos já existem.')
      console.log(avaliacoes.length > 0 ? `Avaliações finais adicionadas: ${avaliacoes.join(', ')}` : 'As avaliações finais já existem.')
    })
    .catch((erro: unknown) => {
      console.error(erro)
      process.exitCode = 1
    })
    .finally(() => prisma.$disconnect())
}
