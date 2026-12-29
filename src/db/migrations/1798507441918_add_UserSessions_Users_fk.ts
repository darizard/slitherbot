import type { Kysely } from 'kysely'

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function up(db: Kysely<any>): Promise<void> {

	await db.schema.alterTable('UserSessions')
		.addForeignKeyConstraint('fk_UserSessions_Users',
								 ['user_id'],
								 'Users',
								 ['user_id'])
		.execute()
}

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function down(db: Kysely<any>): Promise<void> {

	await db.schema.alterTable('UserSessions')
		.dropConstraint('fk_UserSessions_Users')
		.execute()

}
