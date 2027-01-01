/**********************************************************************************************************************
 * Handles twitch authentication functionality, including access token retrieval and refresh.
 **********************************************************************************************************************/

import fs from 'fs'

import { appConfig } from '../../config.js'

import { InsertResult } from 'kysely'

import { fetchNewAAT, validateAAT, fetchNewUAT, validateUAT, refreshUAT, revokeAccessToken } from './requests.js'
import type { AAT, UAT, UATGrantSuccessResponse } from './types.js'
import { isAATValidationSuccessResponse, isUATValidationErrorResponse, isUATRefreshErrorResponse } from './types.js'

import { getAAT, updateAAT, getUATForUser, clearUATs } from '../../db/queries/twitchauth.js'
import { getChannelOAuthTokens, upsertChannels } from '../../db/queries/channels.js'
import { getUserIdForChannel } from '../../db/queries/identity.js'
import { getSubscriptionsForUsers } from '../../db/queries/eventsub.js'
import { setLoginRequired } from '../../db/queries/slitherauth.js'

import { createAlertsToken } from '../eventalertsclient.js'
import { subToEvent } from '../eventsubclient.js'

import { SlitherEventSub as EvtSub } from '../../classes/eventsub.js'

/**
 * Retrieves the OAuth2 Application Access Token from the Database and validates it with Twitch.
 * Fetches a new token from Twitch if necessary and then, if it does, immediately validates the token.
 * @returns {Promise<AAT|undefined>} - The validated OAuth2 Application Access Token,
 * or undefined if the token could not be validated or newly obtained.
 */
export async function getValidatedAAT(): Promise<AAT | undefined> {

    // If valid app access token exists in db and can be validated, return it
    const currentAAT = await getAAT()
    if(currentAAT) {
        const validationResponse = await validateAAT(currentAAT.access_token)
        if(isAATValidationSuccessResponse(validationResponse)) return currentAAT
    } 
    
    // Otherwise, get a new app access token and immediately validate it, then update the DB
    // with the new app token. Return the App Access Token object.
    const AATResponse = await fetchNewAAT()
    if(!AATResponse) return undefined
    const expiresAt = Math.floor(Date.now() / 1000) + AATResponse.expires_in

    // TODO: Test App Access Token validation and ensure Twitch is returning a response with null values
    // in user_id, scopes, and login fields instead of just omitting them, and write validateAAT() accordingly
    if(!await validateAAT(AATResponse.access_token)) return undefined
    const newAAT: AAT = { ...AATResponse, expires_at: expiresAt }

    const tokenUpdateResult = await updateAAT(newAAT)
    if(tokenUpdateResult.numChangedRows && tokenUpdateResult.numChangedRows > 0n) return newAAT

}

/**
* Calls the Twitch API to validate and refresh any User Access Tokens granted to SlitherBot.
* Updates OAuth token data in the database for users whose refresh tokens have been revoked or refreshed.
* For any existing tokens that fail both validation and refresh, remove them from the database.
* (https://dev.twitch.tv/docs/authentication/refresh-tokens/#can-a-refresh-token-become-invalid)
*/
export async function initUATs(): Promise<void> {

    // Successfully refreshed User Access Tokens will be updated in the DB
    const refreshedUATs: (UAT & { user_id: string })[] = []
    // User Access Tokens found to be invalid will be cleared from the DB
    const invalidChannelIds: string[] = []

    // Validate all User Access Tokens
    const tokensToValidate = await getChannelOAuthTokens()
    tokensToValidate.forEach(async (token) => {

        const validationResult = token.twitch_access_token ? await validateUAT(token.twitch_access_token) : undefined
        
        if(!validationResult || isUATValidationErrorResponse(validationResult)) {

            // User Access Token invalid. Attempt to refresh.
            const refreshResult = token.twitch_refresh_token ? await refreshUAT(token.twitch_refresh_token) : undefined
            if(!refreshResult || isUATRefreshErrorResponse(refreshResult)) {
                if(token.twitch_access_token || token.twitch_refresh_token) 
                    invalidChannelIds.push(token.channel_id)
            } else {

                const { access_token, refresh_token, token_type, expires_in } = refreshResult
                const expiresAt = Math.floor(Date.now() / 1000) + expires_in
                
                refreshedUATs.push({ access_token, refresh_token, token_type, expires_at: expiresAt, channel_id: token.channel_id, user_id: token.user_id })
            }   
            
        }

    })

    if(refreshedUATs.length > 0) await upsertChannels(refreshedUATs)

    /*
    * Access token could not be refreshed. This could be because the user
    * manually disconnected Slither in their account settings or because
    * the user changed their Twitch password. At this stage,
    * The user will need to re-consent to the Authorization Code Grant Flow process. 
    * 
    * TODO: User should be able to delete their media from the server, but should not be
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
 * @param {string} code - The Twitch OAuth2 authorization code
 * @returns {Promise<UAT|undefined>} - The Twitch OAuth2 User Access Token data,
 * or undefined if token retrieval fails.
 */
export async function getAccessTokenFromAuthCode(code: string): Promise<UATGrantSuccessResponse | undefined> {

    return await fetchNewUAT(code)
    
}

/**
 * Exchange an auth code for a User Access Token through Twitch OAuth. Immediately validate
 * the token to obtain the corresponding User ID and return the UAT object with user_id attached
 * if successful. Otherwise, return undefined.
 * 
 * @param {string} twitchAuthCode - The auth code generated by Twitch in response to a user granting
 * access to Slither.
 * @returns {Promise<UAT | undefined>} - The access token data 
 */
export async function accessTokenExchange(twitchAuthCode: string): Promise<UAT | undefined> {

    // We have received an Authorization Code from Twitch that we can use to obtain a User Access Token for a user wanting to use
    // SlitherBot. We can send our response to Twitch. POST the auth code to https://id.twitch.tv/oauth2/token with query params:
    // { client_id, client_secret, code, grant_type, redirect_uri }
    const twitchTokenData = await getAccessTokenFromAuthCode(twitchAuthCode)
    if(!twitchTokenData) return undefined

    // Immediately validate the access token to get the userID from Twitch
    const validationResponse = await validateUAT(twitchTokenData.access_token)
    if(!validationResponse || isUATValidationErrorResponse(validationResponse)) return undefined

    const { access_token, refresh_token, expires_in, token_type } = twitchTokenData
    const expiresAt = Math.floor(Date.now() / 1000) + expires_in
    
    return { access_token, refresh_token, token_type, expires_at: expiresAt, channel_id: validationResponse.user_id }
    
}

// Called as a follow-up to a completed twitch User Access Token OAuth flow. Need to add the user
// into the SlitherIDs table if necessary. Afterward, return a JWT containing the payload argument 
// signed with the secret from jwtConfig
export async function registerSlitherUser(userId: string): Promise<void | null> {

    await createAlertsToken(userId)

    // Now that the user has been logged in, subscribe to all nonexisting required subscriptions for that user.
    const existingSubTypes: Set<string> = new Set<string>()
    const subsForUser = await getSubscriptionsForUsers(userId)
    subsForUser.forEach((sub) => { existingSubTypes.add(sub.type) })

    EvtSub.getRequiredUserSubscriptions(userId).forEach(async (requiredSub) => {
        if(!existingSubTypes.has(requiredSub.type) && !await subToEvent(requiredSub.type, requiredSub.channel_id)) {
            console.error(`Error upserting newly registered user's required EventSub user event types for userId ${userId}`)
        }
    })

    void fs.promises.mkdir(`${appConfig.appPath}/resources/alertmedia/${userId}`, { recursive: true} )

    // If this is a re-registration, set login required to false
    await setLoginRequired(userId, false)

}

/**
 * Upserts a user's Twitch OAuth data into the database.
 * 
 * @param {UAT} twitchTokenData - Twitch User Access Token obtainment data
 * @returns {Promise<InsertResult[] | void>} - An array of the DB insert results if successful,
 * otherwise void.
 */
export async function saveTwitchTokens(twitchTokenData: UAT): Promise<InsertResult[] | void> {

    const channelId = twitchTokenData.channel_id
    const userId = await getUserIdForChannel(channelId)

    // If the user already has a twitch access / refresh token recorded in our database, send a revocation request to Twitch
    const oldAccessToken = await getUATForUser(channelId)
    if(oldAccessToken) {
        const revokedError = await revokeAccessToken(oldAccessToken)
        if(revokedError) console.error(`Error response from Access Token Revocation: ${JSON.stringify(revokedError)}`)
    }

    if(!userId) {
        console.error(`Could not retrieve user id for channel ${channelId} when saving Twitch OAuth tokens. Investigate.`)
        return
    }

    // A simple server-side error message is sufficient if there is any error response in token revocation.
    // Continue on to updating the database.
    return await upsertChannels({

        channel_id: channelId,
        user_id: userId,
        twitch_access_token_expires_at: twitchTokenData.expires_at,
        twitch_access_token: twitchTokenData.access_token,
        twitch_refresh_token: twitchTokenData.refresh_token,

    }).catch((upsert_err) => {

        // TODO: Elevate this error as it indicates an internal issue with our database
        console.log(`Error during upsert of Twitch UserAccessToken: ${JSON.stringify(upsert_err)}`)
        return

    })

}

export * as default from './oauth.js'