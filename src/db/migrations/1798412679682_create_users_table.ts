import type { Kysely } from 'kysely'

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function up(db: Kysely<any>): Promise<void> {

	await db.schema.createTable('Users').ifNotExists()
		.addColumn('user_id', 'char(26)', (col) => col.primaryKey())
		.addColumn('display_name', 'varchar(50)', (col) => col.notNull())
		.addColumn('google_id', 'varchar(255)', (col) => col.unique())
		.addColumn('created_at', 'integer', (col) => col.unsigned().notNull())
		.addColumn('email', 'varchar(255)', (col) => col.unique())
		.addColumn('email_verified_at', 'integer', (col) => col.unsigned())
		.addColumn('login', 'varchar(50)', (col) => col.unique())
		.execute()

}

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function down(db: Kysely<any>): Promise<void> {

	await db.schema.dropTable('Users').ifExists().execute()
	
}
