import type { Kysely } from 'kysely'

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function up(db: Kysely<any>): Promise<void> {

	await db.schema.alterTable('EventSubs')
		.addForeignKeyConstraint('fk_EventSubs_Channels',
								 ['channel_id'],
								 'Channels',
								 ['channel_id']).onUpdate('cascade')
		.execute()
		
}

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function down(db: Kysely<any>): Promise<void> {

	await db.schema.alterTable('EventSubs')
		.dropConstraint('fk_EventSubs_Channels')
		.execute()
		
}
