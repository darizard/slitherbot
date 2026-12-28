import { type Kysely } from 'kysely'

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function up(db: Kysely<any>): Promise<void> {

	const appInfoData = await db.selectFrom('AppInfo').selectAll().execute()

	const appOAuthData: { twitch_app_token: string, twitch_token_expires_at: number }[] = []
	for(const appInfoRow of appInfoData) {
		const expirationSeconds = Math.floor((appInfoRow['obtainment_timestamp']) / 1000)
									+ appInfoRow['expires_in']

		appOAuthData.push({ twitch_app_token: appInfoRow['app_access_token'] as string,
							twitch_token_expires_at: expirationSeconds
		 })
	}

	await db.insertInto('AppOAuth').values(appOAuthData).execute()

}

export async function down(db: Kysely<any>): Promise<void> {

	await db.deleteFrom('AppOAuth').execute()
	
}
