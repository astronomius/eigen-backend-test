CREATE TABLE "books" (
	"code" varchar(255) PRIMARY KEY NOT NULL,
	"title" varchar(255) NOT NULL,
	"author" varchar(255) NOT NULL,
	"stock" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "borrow_records" (
	"id" serial PRIMARY KEY NOT NULL,
	"member_code" varchar NOT NULL,
	"book_code" varchar NOT NULL,
	"borrowed_at" timestamp DEFAULT now() NOT NULL,
	"returned_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "members" (
	"code" varchar(255) PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"penalty_end_date" timestamp
);
--> statement-breakpoint
ALTER TABLE "borrow_records" ADD CONSTRAINT "borrow_records_member_code_members_code_fk" FOREIGN KEY ("member_code") REFERENCES "public"."members"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "borrow_records" ADD CONSTRAINT "borrow_records_book_code_books_code_fk" FOREIGN KEY ("book_code") REFERENCES "public"."books"("code") ON DELETE no action ON UPDATE no action;