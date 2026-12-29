import type { Kysely } from 'kysely'

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function up(db: Kysely<any>): Promise<void> {

	await db.schema.alterTable('Channels')
		.addColumn('alerts_token', 'varchar(50)', (col) => col.unique().defaultTo(null))
		.execute()

}

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function down(db: Kysely<any>): Promise<void> {

	await db.schema.alterTable('Channels')
		.dropColumn('alerts_token')
		.execute()

}
