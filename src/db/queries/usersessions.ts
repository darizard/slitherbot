import { Insertable } from 'kysely'
import { db } from '../database.js'
import { DB } from 'kysely-codegen'
import { RefreshTokenClaimsSet } from '../../services/auth/classes/claimssets.js'

/**
 * Map a RefreshTokenClaimsSet to a data row that can be inserted into the UserSessions table
 * 
 * @param claims The JWT claims that will be issued to the user
 * @returns an object which represents a User Session based on the incoming JWT claims
 */
function refreshTokenClaimsToUserSession(claims: RefreshTokenClaimsSet): Insertable<DB['UserSessions']> {
    return {
        refresh_token: claims.hashJTI(),
        user_id: claims.sub,
        family_id: claims.sid,
        created_at: claims.iat,
        expires_at: claims.exp
    }   
}

/**
 * Inserts a new active user session representing the claims of an issued refresh JWT
 * 
 * @param sessionToken 
 * @returns void if successful or the error number if 
 * @throws {@link Error} on any error in building or executing the query
 */
export async function insertNewUserSession(sessionToken: RefreshTokenClaimsSet): Promise<void> {

    try {
        await db.insertInto('UserSessions')
            .values(refreshTokenClaimsToUserSession(sessionToken))
            .executeTakeFirstOrThrow()
    } catch(err) {
        console.error(`Error creating new User Session on the DB side: ${JSON.stringify(err)}`)
        throw err
    }

}