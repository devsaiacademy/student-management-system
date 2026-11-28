CREATE TABLE "course_levels" (
	"course_id" integer NOT NULL,
	"level_id" integer NOT NULL,
	CONSTRAINT "course_levels_course_id_level_id_pk" PRIMARY KEY("course_id","level_id")
);
--> statement-breakpoint
ALTER TABLE "course_levels" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "levels" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(50) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "levels_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "levels" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "enrollments" ALTER COLUMN "level" SET DATA TYPE varchar(50) USING "level"::text;--> statement-breakpoint
-- Seed the catalogue with the levels the old enum had, in its order.
INSERT INTO "levels" ("name", "sort_order") VALUES
	('Level 1', 1),
	('Level 1 - 2', 2),
	('Level 1 - 3', 3),
	('Level 1 - 4', 4),
	('Level 1 - 5', 5),
	('Level 1 - 6', 6),
	('Level 2', 7),
	('Level 2 - 3', 8),
	('Level 3', 9),
	('Level 4', 10),
	('Level 4 - 6', 11),
	('Level 5', 12),
	('Level 6', 13)
ON CONFLICT ("name") DO NOTHING;--> statement-breakpoint
ALTER TABLE "course_levels" ADD CONSTRAINT "course_levels_course_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_levels" ADD CONSTRAINT "course_levels_level_id_fk" FOREIGN KEY ("level_id") REFERENCES "public"."levels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Every existing course keeps offering every level until an admin unlinks some.
INSERT INTO "course_levels" ("course_id", "level_id")
SELECT "courses"."id", "levels"."id" FROM "courses" CROSS JOIN "levels"
ON CONFLICT DO NOTHING;--> statement-breakpoint
CREATE POLICY "course_levels_select_policy" ON "course_levels" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "course_levels_insert_policy" ON "course_levels" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (public.current_user_role() IN ('admin', 'super_admin'));--> statement-breakpoint
CREATE POLICY "course_levels_delete_policy" ON "course_levels" AS PERMISSIVE FOR DELETE TO "authenticated" USING (public.current_user_role() IN ('admin', 'super_admin'));--> statement-breakpoint
CREATE POLICY "levels_select_policy" ON "levels" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "levels_insert_policy" ON "levels" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (public.current_user_role() IN ('admin', 'super_admin'));--> statement-breakpoint
CREATE POLICY "levels_update_policy" ON "levels" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (public.current_user_role() IN ('admin', 'super_admin'));--> statement-breakpoint
CREATE POLICY "levels_delete_policy" ON "levels" AS PERMISSIVE FOR DELETE TO "authenticated" USING (public.current_user_role() IN ('admin', 'super_admin'));--> statement-breakpoint
DROP TYPE "public"."level";