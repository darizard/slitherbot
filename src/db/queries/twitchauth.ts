import { UpdateResult } from 'kysely'
import { db } from '../database.js'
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

export * as default from './twitchauth.js'