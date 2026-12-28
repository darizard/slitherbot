import type { Kysely } from 'kysely'

/* Old Users table needs to be renamed to prevent table naming collision.
 * Remove constraints, then rename table. Add constraints back in after
 * creating the new 'Users' table. */
export async function up(db: Kysely<any>): Promise<void> {

	await db.schema.alterTable('EventSubs')
		.dropConstraint('fk_EventSubs_Users')
		.execute()

	await db.schema.alterTable('Users')
		.renameTo('UsersInitial')
		.execute()

}

export async function down(db: Kysely<any>): Promise<void> {

	await db.schema.alterTable('UsersInitial')
		.renameTo('Users')
		.execute()

	await db.schema.alterTable('EventSubs')
		.addForeignKeyConstraint('fk_EventSubs_Users',
								 ['channel_id'],
								 'Users',
								 ['channel_id'],
								 (constraint) => constraint.onUpdate('cascade')
								 						   .onDelete('cascade'))
		.execute()

}
