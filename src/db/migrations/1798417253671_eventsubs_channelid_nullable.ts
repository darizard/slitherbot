import { type Kysely, sql } from 'kysely'

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function up(db: Kysely<any>): Promise<void> {

	await sql`
		ALTER TABLE EventSubs
			MODIFY COLUMN channel_id varchar(36) NULL
	`.execute(db)

	await db.updateTable('EventSubs')
		.set({
			channel_id: null
		})
		.where('channel_id', '=', '.')
		.execute()

}

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function down(db: Kysely<any>): Promise<void> {

	await db.updateTable('EventSubs')
			.set({
				channel_id: '.'
			})
			.where('channel_id', 'is', null)
			.execute()

	await sql`
		ALTER TABLE EventSubs
			MODIFY COLUMN channel_id varchar(36) NOT NULL
	`.execute(db)

}
