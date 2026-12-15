CREATE TABLE "event_objects" (
	"event_id" text NOT NULL,
	"object_id" text NOT NULL,
	"qualifier" text DEFAULT '' NOT NULL,
	CONSTRAINT "event_objects_event_id_object_id_qualifier_pk" PRIMARY KEY("event_id","object_id","qualifier")
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"time" timestamp with time zone NOT NULL,
	"source" text NOT NULL,
	"attributes" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "metrics" (
	"time" timestamp with time zone NOT NULL,
	"source" text NOT NULL,
	"name" text NOT NULL,
	"object_id" text NOT NULL,
	"value" double precision NOT NULL
);
--> statement-breakpoint
CREATE TABLE "object_changes" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"object_id" text NOT NULL,
	"time" timestamp with time zone NOT NULL,
	"attribute" text NOT NULL,
	"value" jsonb
);
--> statement-breakpoint
CREATE TABLE "object_objects" (
	"source_id" text NOT NULL,
	"target_id" text NOT NULL,
	"qualifier" text DEFAULT '' NOT NULL,
	CONSTRAINT "object_objects_source_id_target_id_qualifier_pk" PRIMARY KEY("source_id","target_id","qualifier")
);
--> statement-breakpoint
CREATE TABLE "objects" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"attributes" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"first_seen" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "event_objects" ADD CONSTRAINT "event_objects_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_objects" ADD CONSTRAINT "event_objects_object_id_objects_id_fk" FOREIGN KEY ("object_id") REFERENCES "public"."objects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "object_changes" ADD CONSTRAINT "object_changes_object_id_objects_id_fk" FOREIGN KEY ("object_id") REFERENCES "public"."objects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "object_objects" ADD CONSTRAINT "object_objects_source_id_objects_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."objects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "object_objects" ADD CONSTRAINT "object_objects_target_id_objects_id_fk" FOREIGN KEY ("target_id") REFERENCES "public"."objects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "event_objects_object" ON "event_objects" USING btree ("object_id");--> statement-breakpoint
CREATE INDEX "events_time" ON "events" USING btree ("time");--> statement-breakpoint
CREATE INDEX "events_type_time" ON "events" USING btree ("type","time");--> statement-breakpoint
CREATE UNIQUE INDEX "metrics_point" ON "metrics" USING btree ("object_id","name","time");--> statement-breakpoint
CREATE INDEX "metrics_name_time" ON "metrics" USING btree ("name","time");--> statement-breakpoint
CREATE INDEX "object_changes_object_time" ON "object_changes" USING btree ("object_id","time");--> statement-breakpoint
CREATE INDEX "object_objects_target" ON "object_objects" USING btree ("target_id");--> statement-breakpoint
CREATE INDEX "objects_type" ON "objects" USING btree ("type");--> statement-breakpoint
-- Row level security on, no policies: Supabase's public API keys can't read or write
-- these tables. The dashboard connects as the database owner, which RLS doesn't apply to.
ALTER TABLE "events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "objects" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "event_objects" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "object_objects" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "object_changes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "metrics" ENABLE ROW LEVEL SECURITY;
