import { Selectable, Insertable, sql, UpdateResult } from 'kysely'
import { DB } from 'kysely-codegen'
import { db } from '../database.js'
import { jsonArrayFrom } from 'kysely/helpers/mysql'
import { AAT } from '../../services/oauth/types.js'

/************************************
 * Twitch-Auth-Related database queries
 ************************************/

export async function getAAT(): Promise<AAT | undefined> {

    try {
        const dbResult = await db.selectFrom('AppOAuth')
            .selectAll()
            .executeTakeFirst()

        return { 
            access_token: dbResult?.twitch_app_token ?? '', 
            expires_at: dbResult?.twitch_token_expires_at ?? 0,
            token_type: `bearer`
        }
        
    } catch(err) {
        console.error(`Error retrieving App Access Token from DB: ${err}`)
        return undefined
    }

}

export async function updateAAT(token: AAT): Promise<UpdateResult> {

    return await db.updateTable('AppOAuth')
        .set({ twitch_app_token: token.access_token,
               twitch_token_expires_at: token.expires_at
         })
        .executeTakeFirst()

}

export async function getActiveChannels(): Promise<string[]> {

    const objArr = await db.selectFrom('Channels')
                            .select('channel_id')
                                .where('twitch_refresh_token', '!=', '')
                            .execute()

    const strArr: string[] = []
    objArr.forEach((item) => strArr.push(item.channel_id))
    return strArr
}

export async function getUserOAuthChannelTokens(tokens?: string[] | string): Promise<Pick<Selectable<DB['Channels']>, 'twitch_access_token' | 'twitch_refresh_token' | 'channel_id'>[]> {

    let UATquery = db.selectFrom('Channels')
        .select('channel_id')
        .select('twitch_access_token')
        .select('twitch_refresh_token')
        
    if(Array.isArray(tokens)) {
        UATquery = UATquery.where('twitch_access_token', 'in', tokens)
    } else if (typeof tokens === 'string') {
        UATquery = UATquery.where('twitch_access_token', '=', tokens)
    } else {
        UATquery = UATquery.where('twitch_access_token', 'is', null)
    }
        
    return await UATquery.execute()
}

export async function getAllUATs(): Promise<Pick<Selectable<DB['Channels']>, 'channel_id' | 'twitch_access_token' | 'twitch_refresh_token'>[]> {

    return await db.selectFrom('Channels')
        .select('channel_id')
        .select('twitch_access_token')
        .select('twitch_refresh_token')
        .where('twitch_access_token', 'is not', null)
        .execute()

}

export async function getUATForUser(userId: string): Promise<string | null | undefined> {

    return (await db.selectFrom('Channels')
        .select('twitch_access_token')
        .where('channel_id', '=', userId)
        .executeTakeFirst())?.twitch_access_token

}

export async function clearUATs(channelIds: string[] | string) {

    channelIds = Array.isArray(channelIds) ? channelIds : [channelIds]

    return await db.updateTable('Channels')
        .set({
            twitch_access_token: null,
            twitch_refresh_token: null,
            twitch_access_token_expires_at: 0
        })
        .where('channel_id', 'in', channelIds)
        .execute()

}

// TODO: Continue migration-focused Refactor from here. Specifically calculate the expiration at all call sites
// and ensure user_id is provided. Potentially refactor the related queries and/or methods if adding user_id
// would introduce any issues.
export async function upsertChannels(channels: Insertable<DB['Channels']>[] | Insertable<DB['Channels']>) {

    return await db.insertInto('Channels')
        .values(channels)
        .onDuplicateKeyUpdate({
            user_id: sql`VALUES(user_id)`,
            twitch_access_token: sql`VALUES(access_token)`,
            twitch_access_token_expires_at: sql`VALUES(expires_at)`,
            twitch_refresh_token: sql`VALUES(refresh_token)`
        })
    .execute()

}

export * as default from './twitchauth.js'