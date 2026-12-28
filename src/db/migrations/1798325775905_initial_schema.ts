/**
 * Initial schema migration code is commented out for safety. 
 * Uncomment the code if actually initializing a database without user info.
 */

import { type Kysely, /*sql*/ } from 'kysely'
/*
import fs from 'fs'
import path from 'path'
*/

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function up(_db: Kysely<any>): Promise<void> {
	
	/*
	const schemaPath = path.join(__dirname, './dumps/initial_schema.sql')
	const schemqSql = fs.readFileSync(schemaPath, 'utf-8')

	const sqlStatements = schemqSql.split(/;\s*$/m)
								   .map((statement) => statement.trim())
								   .filter((statement) => statement.length > 0 && !statement.startsWith('--') && !statement.startsWith('/*'))

	for(const statement of sqlStatements) {
		await sql.raw(statement).execute(db)
	}
	*/
	
}

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function down(_db: Kysely<any>): Promise<void> {

	/*
	await db.schema.dropTable('EventAlerts').ifExists().execute()
	await db.schema.dropTable('EventSubs').ifExists().execute()
	await db.schema.dropTable('SlitherIDs').ifExists().execute()
	await db.schema.dropTable('Users').ifExists().execute()
	await db.schema.dropTable('AppInfo').ifExists().execute()
	*/

}
