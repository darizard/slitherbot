import type { Kysely } from 'kysely'

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function up(db: Kysely<any>): Promise<void> {

	const channelsData = await db.selectFrom('Channels')
								 .select(['user_id', 'channel_id'])
								 .execute()

	const usersData: { user_id: string, display_name: string, created_at: number }[] = []

	for(const channelsRow of channelsData) {

		usersData.push({ user_id: channelsRow.user_id,
						 display_name: channelsRow.channel_id,
						 created_at: 0 })

	}

	await db.insertInto('Users').values(usersData).execute()
	
}

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function down(db: Kysely<any>): Promise<void> {
	
	await db.deleteFrom('Users').execute()

}
