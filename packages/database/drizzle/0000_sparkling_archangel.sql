CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"first_name" varchar(80) NOT NULL,
	"last_name" varchar(80),
	"email" varchar(255) NOT NULL,
	"email_verified" boolean DEFAULT false,
	"password" text,
	"profile_image_url" text,
	"provider" varchar,
	"provider_user_id" varchar,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
