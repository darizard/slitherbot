import * as jose from 'jose'
import { ulid, isValid } from 'ulidx'

import { jwtConfig } from '../../config.js'

import { RefreshTokenClaimsSet } from './classes/claimssets.js'

import { insertNewUserSession } from '../../db/queries/usersessions.js'
import { isMySqlDriverError, DuplicateEntryError } from '../../db/errors.js'

/**
 * Creates a refresh JWT to issue to a given user and inserts a new UserSession 
 * into the database.
 * 
 * @param userId The ID of the user being issued the token. A 26-character ULID.
 * @param familyId The token's session ID if one already exists.
 * @throws {@link RangeError} if familyId is provided but is not a valid ULID.
 * @throws {@link DuplicateEntryError} in the case of a MySQL duplicate entry error.
 * @returns The signed JWT to be securely issued to the user's browser
 * 
 */
export async function generateRefreshToken(userId: string, familyId?: string): Promise<string> {

    if(familyId && !isValid(familyId)) throw new RangeError(
        `Invalid ULID value provided when generating refresh token: "${familyId}"`)
    if(!familyId) familyId = ulid()

    const claimsSet = new RefreshTokenClaimsSet(userId, familyId)

    // Hash the generated char26 sub and store the result in the database
    try {
        await insertNewUserSession(claimsSet)
    } catch(err) {
        if(isMySqlDriverError(err) && err.code === 'ER_DUP_ENTRY') {
            throw new DuplicateEntryError(`Refresh token collision detected.`)
        } else {
            throw err
        }

    }

    const jwt = new jose.SignJWT(claimsSet)
    const refreshSecret = new TextEncoder().encode(jwtConfig.refreshSecret)
    return await jwt.sign(refreshSecret)

}