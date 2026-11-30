CREATE TABLE "turma" (
    "id" UUID NOT NULL,
    "curso_id" UUID NOT NULL,
    "nome" VARCHAR(120) NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "turma_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "turma_curso_id_fkey" FOREIGN KEY ("curso_id") REFERENCES "curso"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "matricula" (
    "turma_id" UUID NOT NULL,
    "estudante_id" UUID NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "matricula_pkey" PRIMARY KEY ("turma_id", "estudante_id"),
    CONSTRAINT "matricula_turma_id_fkey" FOREIGN KEY ("turma_id") REFERENCES "turma"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "matricula_estudante_id_fkey" FOREIGN KEY ("estudante_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "turma_curso_id_idx" ON "turma"("curso_id");
CREATE INDEX "matricula_estudante_id_idx" ON "matricula"("estudante_id");
