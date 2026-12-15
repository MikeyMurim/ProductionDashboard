/*
 * Dashboard store: an OCEL 2.0 event log plus a metrics time series.
 *
 * OCEL 2.0 (https://www.ocel-standard.org/) in its generic relational form:
 *   events          one row per event (type, time, attributes)
 *   objects         one row per object (deploy, pull_request, check, ...)
 *   event_objects   which objects each event involved, with a qualifier (E2O)
 *   object_objects  links between objects, with a qualifier (O2O)
 *   object_changes  time-stamped changes to an object's attributes
 * This maps 1:1 onto the OCEL JSON export (NFR-11).
 *
 * metrics holds sampled numbers (response time, CPU %, requests). Only
 * threshold crossings become events (README, "Event log: OCEL 2.0").
 *
 * Privacy (NFR-4): no customer names, emails or IP addresses anywhere.
 * Sign-ups are stored as counts per period only (FR-9.2).
 */
import {
	pgTable,
	text,
	timestamp,
	jsonb,
	doublePrecision,
	primaryKey,
	index,
	uniqueIndex,
	bigserial
} from 'drizzle-orm/pg-core';

/** Object types from the README. */
export const OBJECT_TYPES = [
	'service', // website, app, accounts
	'component', // a Render web service, worker, cron job or database
	'deploy',
	'pull_request',
	'commit',
	'check', // a synthetic check target, e.g. check:website
	'incident',
	'signup_period'
] as const;

/** Providers that write to the store. */
export const SOURCES = ['checker', 'render', 'github', 'clerk', 'cloudflare', 'ga4', 'dashboard'] as const;

export const events = pgTable(
	'events',
	{
		id: text('id').primaryKey(), // stable, e.g. "github:pr_opened:flowstate-website#123"
		type: text('type').notNull(), // e.g. "pr_merged", "deploy_live", "check_failed"
		time: timestamp('time', { withTimezone: true }).notNull(),
		source: text('source').notNull(),
		attributes: jsonb('attributes').$type<Record<string, unknown>>().notNull().default({}),
		recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow()
	},
	(t) => [index('events_time').on(t.time), index('events_type_time').on(t.type, t.time)]
);

export const objects = pgTable(
	'objects',
	{
		id: text('id').primaryKey(), // e.g. "pull_request:flowstate-website#123"
		type: text('type').notNull(),
		attributes: jsonb('attributes').$type<Record<string, unknown>>().notNull().default({}),
		firstSeen: timestamp('first_seen', { withTimezone: true }).notNull().defaultNow()
	},
	(t) => [index('objects_type').on(t.type)]
);

export const eventObjects = pgTable(
	'event_objects',
	{
		eventId: text('event_id')
			.notNull()
			.references(() => events.id, { onDelete: 'cascade' }),
		objectId: text('object_id')
			.notNull()
			.references(() => objects.id, { onDelete: 'cascade' }),
		qualifier: text('qualifier').notNull().default('') // e.g. "merged", "target", "caused_by"
	},
	(t) => [primaryKey({ columns: [t.eventId, t.objectId, t.qualifier] }), index('event_objects_object').on(t.objectId)]
);

export const objectObjects = pgTable(
	'object_objects',
	{
		sourceId: text('source_id')
			.notNull()
			.references(() => objects.id, { onDelete: 'cascade' }),
		targetId: text('target_id')
			.notNull()
			.references(() => objects.id, { onDelete: 'cascade' }),
		qualifier: text('qualifier').notNull().default('') // e.g. deploy "deploys" commit
	},
	(t) => [primaryKey({ columns: [t.sourceId, t.targetId, t.qualifier] }), index('object_objects_target').on(t.targetId)]
);

export const objectChanges = pgTable(
	'object_changes',
	{
		id: bigserial('id', { mode: 'number' }).primaryKey(),
		objectId: text('object_id')
			.notNull()
			.references(() => objects.id, { onDelete: 'cascade' }),
		time: timestamp('time', { withTimezone: true }).notNull(),
		attribute: text('attribute').notNull(), // e.g. "status"
		value: jsonb('value') // e.g. "red"
	},
	(t) => [index('object_changes_object_time').on(t.objectId, t.time)]
);

export const metrics = pgTable(
	'metrics',
	{
		time: timestamp('time', { withTimezone: true }).notNull(),
		source: text('source').notNull(),
		name: text('name').notNull(), // e.g. "response_ms", "check_ok", "cpu_pct"
		objectId: text('object_id').notNull(), // what it measures, e.g. "check:website"
		value: doublePrecision('value').notNull()
	},
	(t) => [
		uniqueIndex('metrics_point').on(t.objectId, t.name, t.time),
		index('metrics_name_time').on(t.name, t.time)
	]
);
