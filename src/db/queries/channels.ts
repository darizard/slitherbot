import { DB } from 'kysely-codegen'
import { type Selectable, type Insertable, sql } from 'kysely'

import { db } from '../database.js'

import type { UAT } from '../../services/oauth/types.js'

function channelOAuthTokensToUATs(tokens: Selectable<DB['Channels']>[]): UAT[] {

    const UATs: UAT[] = []

    return UATs
}

export async function getChannelOAuthTokens(channelId?: string[] | string): Promise<Partial<Selectable<DB['Channels']>>[]> {

    let UATquery = db.selectFrom('Channels')
        .select('channel_id')
        .select('user_id')
        .select('twitch_access_token')
        .select('twitch_refresh_token')
        
    if(Array.isArray(channelId)) {
        UATquery = UATquery.where('channel_id', 'in', channelId)
    } else if (typeof channelId === 'string') {
        UATquery = UATquery.where('channel_id', '=', channelId)
    }
        
    return await UATquery.execute()
}

export async function upsertChannels(channels: Insertable<DB['Channels']>[] | Insertable<DB['Channels']>) {

    return await db.insertInto('Channels')
        .values(channels)
        .onDuplicateKeyUpdate({
            user_id: sql`VALUES(user_id)`,
            channel_id: sql`VALUES(channel_id)`,
            twitch_access_token: sql`VALUES(access_token)`,
            twitch_access_token_expires_at: sql`VALUES(expires_at)`,
            twitch_refresh_token: sql`VALUES(refresh_token)`
        })
    .execute()

}