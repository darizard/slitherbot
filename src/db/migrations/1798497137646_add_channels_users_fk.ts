import type { Kysely } from 'kysely'

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function up(db: Kysely<any>): Promise<void> {

	await db.schema.alterTable('Channels')
		.addForeignKeyConstraint('fk_Channels_Users',
								 ['user_id'],
								 'Users',
								 ['user_id'])
		.execute()

}

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function down(db: Kysely<any>): Promise<void> {
	
	await db.schema.alterTable('Channels')
		.dropConstraint('fk_Channels_Users')
		.execute()
		
}
