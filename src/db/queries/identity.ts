import { db } from '../database.js'

export async function getUserIdForChannel(channelId: string): Promise<string | undefined> {

    const row = await db.selectFrom('Channels')
                   .select('user_id')
                   .where('channel_id', '=', channelId)
                   .executeTakeFirst()

    return row?.user_id
    
}