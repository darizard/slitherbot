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
        const dbResult = await db.selectFrom('AppInfo')
            .selectAll()
            .executeTakeFirst()

        return { 
            access_token: dbResult?.app_access_token ?? '', 
            expires_in: dbResult?.expires_in ?? -1, 
            obtainment_timestamp: dbResult?.obtainment_timestamp?? -1,
            token_type: `bearer`
        }
        
    } catch(err) {
        console.error(`Error retrieving App Access Token from DB: ${err}`)
        return undefined
    }

}

export async function updateAAT(token: AAT): Promise<UpdateResult> {

    return await db.updateTable('AppInfo')
        .set({ app_access_token: token.access_token,
               expires_in: token.expires_in,
               obtainment_timestamp: Date.now()
         })
        .executeTakeFirst()

}

// Get all db info on users for whom we have a Twitch User Refresh Token
export async function getActiveUsers(): Promise<Selectable<DB['Users']>[]> {

    return await db.selectFrom('Users')
        .selectAll()
        .select((builder) => [
            jsonArrayFrom(
                builder.selectFrom('Users').select('scopes')
            ).as('Users')
        ])
            .where('refresh_token', '!=', '')
        .execute()

}

export async function getActiveChannels(): Promise<string[]> {

    const objArr = await db.selectFrom('Users')
                            .select('channel_id')
                                .where('refresh_token', '!=', '')
                            .execute()

    const strArr: string[] = []
    objArr.forEach((item) => strArr.push(item.channel_id))
    return strArr
}

export async function getUserOAuthChannelTokens(tokens?: string[] | string): Promise<Pick<Selectable<DB['Users']>, 'access_token' | 'refresh_token' | 'channel_id'>[]> {

    let UATquery = db.selectFrom('Users')
        .select('channel_id')
        .select('access_token')
        .select('refresh_token')
        
    if(Array.isArray(tokens)) {
        UATquery = UATquery.where('access_token', 'in', tokens)
    } else if (typeof tokens === 'string') {
        UATquery = UATquery.where('access_token', '=', tokens)
    } else {
        UATquery = UATquery.where('access_token', '!=', '')
    }
        
    return await UATquery.execute()
}

export async function getAllUATs(): Promise<Pick<Selectable<DB['Users']>, 'channel_id' | 'access_token' | 'refresh_token'>[]> {

    return await db.selectFrom('Users')
        .select('channel_id')
        .select('access_token')
        .select('refresh_token')
        .where('access_token', '!=', '')
        .execute()

}

export async function getUATForUser(userId: string): Promise<string | undefined> {

    return (await db.selectFrom('Users')
        .select('access_token')
        .where('channel_id', '=', userId)
        .executeTakeFirst())?.access_token

}

export async function clearUATs(channelIds: string[] | string) {

    channelIds = Array.isArray(channelIds) ? channelIds : [channelIds]

    return await db.updateTable('Users')
        .set({
            access_token: '',
            refresh_token: '',
            expires_in: -1,
            obtainment_timestamp: -1
        })
        .where('channel_id', 'in', channelIds)
        .execute()

}

export async function getFullUserByChannelId(channelId: string): Promise<Selectable<DB['Users']> | undefined> {

    return await db.selectFrom('Users')
        .selectAll()
        .where('channel_id', '=', channelId)
        .executeTakeFirst()

}

export async function getLimitedUserByChannelId(channelId: string): Promise<Pick<Selectable<DB['Users']>, 'channel_id' | 'scopes'> | undefined> {

    return await db.selectFrom('Users')
        .select(['channel_id', 'scopes'])
        .where('channel_id', '=', channelId)
        .executeTakeFirst()

}

export async function upsertUsers(users: Insertable<DB['Users']>[] | Insertable<DB['Users']>) {

    return await db.insertInto('Users')
        .values(users)
        .onDuplicateKeyUpdate({
            access_token: sql`VALUES(access_token)`,
            scopes: sql`VALUES(scopes)`,
            expires_in: sql`VALUES(expires_in)`,
            obtainment_timestamp: sql`VALUES(obtainment_timestamp)`,
            refresh_token: sql`VALUES(refresh_token)`
        })
    .execute()

}

export * as default from './twitchauth.js'