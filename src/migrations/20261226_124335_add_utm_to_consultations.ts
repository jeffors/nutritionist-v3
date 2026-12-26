import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "consultations" ADD COLUMN "utm_utm_source" varchar;
  ALTER TABLE "consultations" ADD COLUMN "utm_utm_medium" varchar;
  ALTER TABLE "consultations" ADD COLUMN "utm_utm_campaign" varchar;
  ALTER TABLE "consultations" ADD COLUMN "utm_utm_content" varchar;
  ALTER TABLE "consultations" ADD COLUMN "utm_utm_term" varchar;
  ALTER TABLE "consultations" ADD COLUMN "utm_yclid" varchar;
  ALTER TABLE "consultations" ADD COLUMN "utm_landing_page" varchar;
  ALTER TABLE "consultations" ADD COLUMN "utm_referrer" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "consultations" DROP COLUMN "utm_utm_source";
  ALTER TABLE "consultations" DROP COLUMN "utm_utm_medium";
  ALTER TABLE "consultations" DROP COLUMN "utm_utm_campaign";
  ALTER TABLE "consultations" DROP COLUMN "utm_utm_content";
  ALTER TABLE "consultations" DROP COLUMN "utm_utm_term";
  ALTER TABLE "consultations" DROP COLUMN "utm_yclid";
  ALTER TABLE "consultations" DROP COLUMN "utm_landing_page";
  ALTER TABLE "consultations" DROP COLUMN "utm_referrer";`)
}
