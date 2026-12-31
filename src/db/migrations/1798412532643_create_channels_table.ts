import type { Kysely } from 'kysely'

export async function up(db: Kysely<any>): Promise<void> {

	await db.schema.createTable('Channels').ifNotExists()
		.addColumn('channel_id', 'varchar(36)', (col) => col.primaryKey())
		.addColumn('user_id', 'char(26)', (col) => col.notNull())
		.addColumn('twitch_access_token', 'varchar(50)')
		.addColumn('twitch_refresh_token', 'varchar(50)')
		.addColumn('twitch_access_token_expires_at', 'integer', (col) => col.unsigned())
		.execute()

}

export async function down(db: Kysely<any>): Promise<void> {

	await db.schema.dropTable('Channels').ifExists().execute()

}
