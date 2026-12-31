import { type Kysely, sql } from 'kysely'

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function up(db: Kysely<any>): Promise<void> {

	await db.schema.createTable('UserSessions').ifNotExists()
		.addColumn('refresh_token', 'char(32)', (col) => col.primaryKey())
		.addColumn('user_id', 'char(26)', (col) => col.notNull())
		.addColumn('family_id', 'char(26)', (col) => col.notNull())
		.addColumn('expires_at', 'integer', (col) => col.unsigned().notNull())
		.addColumn('created_at', 'integer', (col) => col.unsigned().notNull())
		.addColumn('status', sql`enum('active', 'used', 'revoked')`, (col) => col.notNull().defaultTo('active'))
		.execute()

}

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function down(db: Kysely<any>): Promise<void> {

	await db.schema.dropTable('UserSessions').ifExists()
		.execute()

}
