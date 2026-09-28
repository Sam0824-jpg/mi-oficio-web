-- Las cuentas que ya existían terminaron el alta. Las nuevas empiezan en false.
ALTER TABLE "User" ADD COLUMN "onboardingComplete" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "User" ALTER COLUMN "onboardingComplete" SET DEFAULT false;
