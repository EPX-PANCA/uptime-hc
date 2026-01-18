-- AlterTable
ALTER TABLE "Monitor" ADD COLUMN     "port" INTEGER,
ADD COLUMN     "type" TEXT NOT NULL DEFAULT 'http';
