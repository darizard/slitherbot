import type { Kysely } from 'kysely'
import { ulid } from 'ulidx'

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function up(db: Kysely<any>): Promise<void> {

	const usersInitialData = await db.selectFrom('UsersInitial').selectAll().execute()
	const channelsData: { channel_id: string, 
		 				  user_id: string, 
						  twitch_access_token: string,
						  twitch_refresh_token: string,
						  twitch_access_token_expires_at: number }[] = []

	for(const usersInitialRow of usersInitialData) {
		
		let expirationSeconds = Math.floor(usersInitialRow['obtainment_timestamp'] / 1000)
							+ usersInitialRow['expires_in']
		expirationSeconds = expirationSeconds < 0 ? 0 : expirationSeconds

		channelsData.push({ channel_id: usersInitialRow['channel_id'],
							user_id: ulid(),
							twitch_access_token: usersInitialRow['access_token'] || null,
							twitch_refresh_token: usersInitialRow['refresh_token'] || null,
							twitch_access_token_expires_at: expirationSeconds
		 })
		 
	}

	await db.insertInto('Channels').values(channelsData).execute()

}

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function down(db: Kysely<any>): Promise<void> {

	db.deleteFrom('Channels').execute()

}