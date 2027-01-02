import { DB } from 'kysely-codegen'
import { sql } from 'kysely'
import type { Selectable, Insertable } from 'kysely'

import { db } from '../database.js'

import { UATTokenPair } from '../../services/oauth/types/internal.js'

function toTokenPairs(rows: Pick<Selectable<DB['Channels']>, 
    'channel_id' | 'twitch_access_token' | 'twitch_refresh_token' | 'twitch_access_token_expires_at'>[]): UATTokenPair[] {

    const tokenPairs: UATTokenPair[] = []

    for(const row of rows) {
        if(!row.twitch_refresh_token) continue
        tokenPairs.push({
            access_token: row.twitch_access_token,
            refresh_token: row.twitch_refresh_token,
            channel_id: row.channel_id,
            expires_at: row.twitch_access_token_expires_at ?? 0
        })
    }
    return tokenPairs
}

export async function getOAuthTokenPairs(channelId?: string[] | string): Promise<UATTokenPair[]> {

    let UATquery = db.selectFrom('Channels')
        .select('channel_id')
        .select('twitch_access_token')
        .select('twitch_refresh_token')
        .select('twitch_access_token_expires_at')
        .where('twitch_refresh_token', 'is not', null)
        
    if(Array.isArray(channelId)) {
        UATquery = UATquery.where('channel_id', 'in', channelId)
    } else if (typeof channelId === 'string') {
        UATquery = UATquery.where('channel_id', '=', channelId)
    }
        
    return toTokenPairs(await UATquery.execute())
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

export async function refreshUATs(tokens: UATTokenPair[]): Promise<number> {

    const buildRows = (tokens: UATTokenPair[]) => {
        let rows: string = ""
        tokens.forEach((token) => {
            rows += `ROW(${token.channel_id}, ${token.access_token}, ${token.refresh_token}, ${token.expires_at}),`
        })
        return rows.substring(0, rows.length - 1)
    }

    const result = await sql`UPDATE Channels AS c
                             JOIN(
                                VALUES
                                    ${buildRows(tokens)}
                             ) AS v(channel_id, access_token, refresh_token, expires_at)
                             ON c.channel_id = v.channel_id
                             SET
                               c.twitch_access_token = v.access_token,
                               c.twitch_refresh_token = v.refresh_token,
                               c.twitch_access_token_expires_at = v.expires_at;`.execute(db)

    // If NaN or 0, return 0
    return Number(result.numAffectedRows ? result.numAffectedRows : 0)

}

export async function clearUATs(channelIds: string[] | string) {

    channelIds = Array.isArray(channelIds) ? channelIds : [channelIds]

    return await db.updateTable('Channels')
        .set({
            twitch_access_token: null,
            twitch_refresh_token: null,
            twitch_access_token_expires_at: null
        })
        .where('channel_id', 'in', channelIds)
        .execute()

}