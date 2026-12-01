ALTER TABLE "usuario" ADD COLUMN "suspenso_em" TIMESTAMP(3);

CREATE TABLE "historico_suspensao" (
    "id" SERIAL NOT NULL,
    "conta_id" UUID NOT NULL,
    "autor_id" UUID NOT NULL,
    "suspensa" BOOLEAN NOT NULL,
    "motivo" VARCHAR(300) NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "historico_suspensao_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "historico_suspensao_conta_id_id_idx" ON "historico_suspensao"("conta_id", "id");
