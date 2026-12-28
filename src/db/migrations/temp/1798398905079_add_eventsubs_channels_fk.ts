import type { Kysely } from 'kysely'

export async function up(db: Kysely<any>): Promise<void> {

	/* Re-add the FK constraint for the channel_id column. This now points to
	 * the Channels table rather than the Users table. */
	await db.schema.alterTable('EventSubs')
		.addForeignKeyConstraint('fk_EventSubs_Channels', 
								['channel_id'], // Source table col
								'Channels', ['channel_id'], // Target table col
								(constraint) => constraint.onUpdate('cascade'))
		.execute()

}

export async function down(db: Kysely<any>): Promise<void> {

	// EventSubs foreign key needs to be set back to Users table
	await db.schema.alterTable('EventSubs')
		.dropConstraint('fk_EventSubs_Channels')
		.execute()

}
