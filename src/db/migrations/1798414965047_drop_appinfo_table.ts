import type { Kysely } from 'kysely'

export async function up(db: Kysely<any>): Promise<void> {
	
	await db.schema.dropTable('AppInfo').ifExists().execute()

}

export async function down(db: Kysely<any>): Promise<void> {
	
	await db.schema.createTable('AppInfo').ifNotExists()
			.addColumn('app_access_token', 'varchar(50)', (col) => col.primaryKey())
			.addColumn('obtainment_timestamp', 'bigint')
			.addColumn('expires_in', 'integer')
			.execute()

	const appOAuthData = await db.selectFrom('AppOAuth').selectAll().execute()
	const appInfoData: { app_access_token: string,
						 obtainment_timestamp: number,
						 expires_in: number }[] = []
	
	for(const appOAuthRow of appOAuthData) {

		const expiresIn = appOAuthRow['twitch_token_expires_at'] - Math.floor(Date.now() / 1000)
		appInfoData.push({ app_access_token: appOAuthRow['twitch_app_token'],
						   obtainment_timestamp: Date.now(),
						   expires_in: expiresIn
		 })

	}

	await db.insertInto('AppInfo').values(appInfoData).execute()

}
