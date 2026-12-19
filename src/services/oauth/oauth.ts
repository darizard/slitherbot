/**********************************************************************************************************************
 * Handles twitch authentication functionality, including access token retrieval and refresh.
 **********************************************************************************************************************/

import { InsertResult } from 'kysely'

import { twitchConfig, hostConfig } from '../../config.js'

import { fetchNewAAT, validateAAT, validateUAT, refreshUAT, revokeAccessToken } from './requests.js'

import type { AAT, UAT, UATGrantRequest } from './types.js'

import { isUATValidationErrorResponse, isUATRefreshErrorResponse, isUATGrantSuccessResponse } from './types.js'

import { getAAT, updateAAT, getUserOAuthChannelTokens, getUATForUser, clearUATs, upsertUsers } from '../../db/queries/twitchauth.js'

const AUTH_STATES = new Set<string>()

/**
 * Retrieves the OAuth2 Application Access Token from the Database and validates it with Twitch.
 * Fetches a new token from Twitch if necessary and then, if it does, immediately validates the token.
 * @returns {Promise<AAT|undefined>} - The validated OAuth2 Application Access Token,
 * or undefined if the token could not be validated or newly obtained.
 */
export async function getValidatedAAT(): Promise<AAT | undefined> {

    // If valid app access token exists in db and can be validated, return it
    const currentAAT: AAT | undefined = await getAAT()
    if(currentAAT && await validateAAT(currentAAT.access_token)) return currentAAT

    // Otherwise, get a new app access token and immediately validate it, then update the DB
    // with the new app token. Return the App Access Token object.
    const AATResponse = await fetchNewAAT()
    if(!AATResponse) return undefined
    const obtainmentTimestamp = Date.now() / 1000

    // TODO: Test App Access Token validation and ensure Twitch is returning a response with null values
    // in user_id, scopes, and login fields instead of just omitting them, and write validateAAT() accordingly
    if(!await validateAAT(AATResponse.access_token)) return undefined
    const newAAT: AAT = { ...AATResponse, obtainment_timestamp: obtainmentTimestamp }

    const tokenUpdateResult = await updateAAT(newAAT)
    if(tokenUpdateResult.numChangedRows && tokenUpdateResult.numChangedRows > 0n) return newAAT

}

/**
* Calls the Twitch API to validate and refresh any User Access Tokens granted to SlitherBot.
* Updates OAuth token data in the database for users whose refresh tokens have been revoked or refreshed.
* (https://dev.twitch.tv/docs/authentication/refresh-tokens/#can-a-refresh-token-become-invalid)
*/
export async function initUATs(): Promise<void> {

    // Successfully refreshed User Access Tokens will be updated in the DB
    const refreshedUATs: (UAT & { channel_id: string })[] = []
    // User Access Tokens found to be invalid will be cleared from the DB
    const invalidChannelIds: string[] = []

    // Validate all User Access Tokens
    const tokensToValidate = await getUserOAuthChannelTokens()
    tokensToValidate.forEach(async (token) => {

        const validationResult = await validateUAT(token.access_token)
        if(!validationResult) return
        if(isUATValidationErrorResponse(validationResult)) {

            // User Access Token invalid. Attempt to refresh.
            const refreshResult = await refreshUAT(token.refresh_token)
            if(!refreshResult) return
            
            if(isUATRefreshErrorResponse(refreshResult)) invalidChannelIds.push(token.channel_id)
            else {
                const obtainmentTimestamp = Date.now() / 1000
                refreshedUATs.push({ ...refreshResult, obtainment_timestamp: obtainmentTimestamp, channel_id: token.channel_id })
            }   
            
        }

    })

    if(refreshedUATs.length > 0) await upsertUsers(refreshedUATs)

    /*
    * Access token could not be refreshed. This could be because the user
    * manually disconnected Slither in their account settings or because
    * the user changed their Twitch password. At this stage,
    * The user will need to re-consent to the Authorization Code Grant Flow process. 
    * 
    * TODO:
    * User should be able to delete their media from the server, but should not be
    * able to upload media or otherwise change alert settings.
    * 
    * PLAN:
    * Design a Kysely migration to make the Users.access_token and Users.refresh_token fields nullable.
    * A value in the Users.refresh_token field is NULL iif Slither does not have an active, valid OAuth2 authorization for the user.
    * clearUATs should set the access_token, refresh_token field values to NULL and the obtainment_timestamp, expires_in field values to -1
    * 
    * Also use this opportunity to improve DB semantics, i.e. change the names of the 'Users' and 'SlitherIDs' tables.
    */
    if(invalidChannelIds.length > 0) clearUATs(invalidChannelIds)

}

/**
 * Use the authorization code granted by Twitch according to the Authorization Code grant flow
 * (https://dev.twitch.tv/docs/authentication/getting-tokens-oauth/#authorization-code-grant-flow)
 * to request OAuth2 information for the user (POST https://id.twitch.tv/oauth2/token).
 * @param {string} code - The Twitch OAuth2 Authorization Code
 * @returns {Promise<UAT|undefined>} - The Twitch OAuth2 User Access Token data,
 * or undefined if token retrieval fails.
 */
export async function fetchUAT(code: string): Promise<UAT | undefined> {

    const tokenRequest: UATGrantRequest = {
        client_id: `${twitchConfig.clientId}`,
        client_secret: `${twitchConfig.clientSecret}`,
        code: `${code}`,
        grant_type: 'authorization_code',
        redirect_uri: `https://${hostConfig.hostName}/slither/auth/oauth`
    }

    return await fetch(`https://id.twitch.tv/oauth2/token`, {
        method: 'POST',
        body: new URLSearchParams(tokenRequest)
    }).then(async (res) => {

        const obtainmentTimestamp = Date.now() / 1000
        const twitchResponse = await res.json()

        if(isUATGrantSuccessResponse(twitchResponse)) {
            return { ...twitchResponse, obtainment_timestamp: obtainmentTimestamp }
        }

        return undefined
    })

}


export async function upsertUserOAuth(twitchTokenData: UAT, userID: string, obtainmentTimestamp: number): Promise<InsertResult[] | void> {

    // If the user already has a twitch access / refresh token recorded in our database, send a revocation request to Twitch
    const oldAccessToken = await getUATForUser(userID)
    if(oldAccessToken) {
        const revokedError = await revokeAccessToken(oldAccessToken)
        if(revokedError) console.error(`Error response from Access Token Revocation: ${JSON.stringify(revokedError)}`)
    }

    // A simple server-side error message is sufficient if there is any error response in token revocation.
    // Continue on to updating the database.
    return await upsertUsers({

        channel_id: userID,
        expires_in: twitchTokenData.expires_in,
        access_token: twitchTokenData.access_token,
        refresh_token: twitchTokenData.refresh_token,
        scopes: JSON.stringify(twitchTokenData.scope),
        obtainment_timestamp: obtainmentTimestamp

    }).catch((upsert_err) => {

        // TODO: Elevate this error as it indicates an internal issue with our database
        console.log(`Error during upsert of Twitch UserAccessToken: ${JSON.stringify(upsert_err)}`)
        return
        
    })

}

export function hasAuthState(state: string): boolean {

    return AUTH_STATES.has(state)

}

export function addAuthState(state: string): void {

    AUTH_STATES.add(state)

}

export function deleteAuthState(state: string): boolean {

    return AUTH_STATES.delete(state)

}

export * as default from './oauth.js'