CREATE TYPE "DificuldadeQuestao" AS ENUM ('facil', 'media', 'dificil');
ALTER TABLE "questao" ADD COLUMN "tema" VARCHAR(60), ADD COLUMN "dificuldade" "DificuldadeQuestao";
ALTER TABLE "avaliacao" ADD COLUMN "simulado" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "avaliacao_questao" ADD COLUMN "tema_simulado" VARCHAR(60);
