CREATE TABLE "employees" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "employees_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"email" text NOT NULL,
	"country" text NOT NULL,
	"department" text NOT NULL,
	"job_title" text NOT NULL,
	"joined_on" date NOT NULL,
	"leaving_date" date
);
--> statement-breakpoint
CREATE TABLE "salaries" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "salaries_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"employee_id" integer NOT NULL,
	"amount" bigint NOT NULL,
	"currency" text NOT NULL,
	"effective_date" date NOT NULL,
	"reason" text NOT NULL,
	"cancelled" boolean DEFAULT false NOT NULL,
	CONSTRAINT "salary_above_zero" CHECK ("salaries"."amount" > 0)
);
--> statement-breakpoint
ALTER TABLE "salaries" ADD CONSTRAINT "salaries_employee_id_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "salaries_by_employee_and_date" ON "salaries" USING btree ("employee_id","effective_date");