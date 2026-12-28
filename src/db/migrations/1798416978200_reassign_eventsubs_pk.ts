import { type Kysely, sql } from 'kysely'

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function up(db: Kysely<any>): Promise<void> {

	// Use raw sql so that the table is only rebuilt once
	await sql`
		ALTER TABLE EventSubs
			DROP PRIMARY KEY,
			ADD PRIMARY KEY (sub_id)
	`.execute(db)

}

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function down(db: Kysely<any>): Promise<void> {
	
	await sql`
		ALTER TABLE EventSubs
			DROP PRIMARY KEY,
			ADD PRIMARY KEY (channel_id, type)
	`.execute(db)
}
