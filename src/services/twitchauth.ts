/**********************************************************************************************************************
 * Handles twitch authentication functionality, including access token retrieval and refresh.
 **********************************************************************************************************************/

import { Insertable, InsertResult } from 'kysely'
import { DB } from 'kysely-codegen'

import { twitchConfig, hostConfig } from '../config.js'

import { fetchNewAAT, validateAAT } from './helpers/twitchauth.js'

import type { AAT, UAT, UATGrantRequest, UATRefreshRequest, UATRefreshResponse,  UATValidationResponse, UATValidationErrorResponse } from '../types/authtypes.js'
import { isUATRefreshResponse, isUATValidationResponse, isUATValidationErrorResponse } from '../types/authtypes.js'

import twitchauthsql from '../db/queries/twitchauth.js'

const AUTH_STATES = new Set<string>()

export async function getValidatedAAT(): Promise<AAT | undefined> {

    // If valid app access token exists in db and can be validated, return it
    const currentAAT: AAT | undefined = await twitchauthsql.getAAT()
    if(currentAAT && await validateAAT(currentAAT)) return currentAAT

    // Otherwise, get a new app access token and immediately validate it, then update the DB
    // with the new app token. Return the App Access Token object.
    const newAAT = await fetchNewAAT()
    if(!newAAT) return undefined

    // TODO: Test App Access Token validation and ensure Twitch is returning a response with null values
    // in user_id, scopes, and login fields instead of just omitting them, and write validateAAT() accordingly
    if(!await validateAAT(newAAT)) return undefined

    const tokenUpdateResult = await twitchauthsql.updateAAT(newAAT)
    if(tokenUpdateResult.numChangedRows && tokenUpdateResult.numChangedRows > 0n) return newAAT

}

/*
*  Uses the Twitch API to validate and refresh any User Access Tokens granted to SlitherBot. Also handles any refresh tokens
*  that have become invalid due to users disconnecting SlitherBot in their Twitch connections or changing their Twitch 
*  password (https://dev.twitch.tv/docs/authentication/refresh-tokens/#can-a-refresh-token-become-invalid).
*  We will maintain the user in the database but clear any token data they have.
*/
export async function initOAuthUATs(tokens: string | string[] | null = null): Promise<void> {

    // If tokens is null, validate all tokens. Otherwise validate the token(s) provided.
    const tokensToValidate = tokens === null ? await twitchauthsql.getAllUATs() : await twitchauthsql.getUATs(tokens)

    // Internal helper/organization functions defined within this one
    const invalidAccessTokens = await validateUATs(tokensToValidate)
    const refreshTokenResults = await refreshUATs(invalidAccessTokens)

    const tokensToUpsert: Insertable<DB['Users']>[] = []
    const channelIDsToClear: string[] = []

    for(let refresh_result of refreshTokenResults) {
        refresh_result.valid ? tokensToUpsert.push({channel_id: refresh_result.channel_id,
                                                     access_token: refresh_result.access_token,
                                                     refresh_token: refresh_result.refresh_token,
                                                     expires_in: refresh_result.expires_in,
                                                     scopes: refresh_result.scopes,
                                                     obtainment_timestamp: refresh_result.obtainment_timestamp}) 

                             : channelIDsToClear.push(refresh_result.channel_id)
    }

    if(tokensToUpsert.length > 0) await twitchauthsql.upsertUsers(tokensToUpsert)
    if(channelIDsToClear.length > 0) await clearUATs(channelIDsToClear)

}



// ******************************HELPER FUNCTIONS INTERNAL TO OVERALL VALIDATION AND REFRESH******************************
// Validates the provided User Access Token(s) with the Twitch API /oauth/validate endpoint. Any tokens that Twitch returns
// as _invalid) are returned in an array containing objects of type:
//                              { channel_id: string, access_token: string, refresh_token: string }
async function validateUATs(tokens: { channel_id: string, access_token: string, refresh_token: string}[]): Promise<{ channel_id: string, access_token: string, refresh_token: string}[]> {
        const invalidTokens: { channel_id: string, access_token: string, refresh_token: string }[] = []

    for(let token of tokens) {
        // Token validation documentation:
        // https://dev.twitch.tv/docs/authentication/validate-tokens/
        await fetch(new Request(`https://id.twitch.tv/oauth2/validate`, 
                                { method: 'GET',
                                    headers: { Authorization: `OAuth ${token.access_token}` } 
                                }
        )).then(async (res) => {

            const twitchResponse = await res.json()
            if(isUATValidationResponse(twitchResponse as UATValidationResponse)) { 
                return 
            }
            else if(isUATValidationErrorResponse(twitchResponse as UATValidationErrorResponse)) {
                invalidTokens.push(token)
            }
            else {
                // TODO: Elevate this logging to urgent priority as this may indicate a change in Twitch's OAuth system that breaks our integration with it.
                console.log(`Received unexpected response from Twitch at their Access Token Validation endpoint`)
            }

        })
    }
    return invalidTokens
}

async function refreshUATs(tokens: { channel_id: string, refresh_token: string }[]): Promise<({ valid: boolean } & Insertable<DB['Users']>)[]> {

    const refresh_results_arr: ({ valid: boolean } & Insertable<DB['Users']>)[] = []

    for(let token of tokens) {

        const refreshRequestBody: UATRefreshRequest = {
            client_id: twitchConfig.clientId,
            client_secret: twitchConfig.clientSecret,
            refresh_token: encodeURIComponent(token.refresh_token),
            grant_type: 'refresh_token'
        }

        // Refreshing Access Tokens documentation at:
        // https://dev.twitch.tv/docs/authentication/refresh-tokens/
        await fetch(new Request(`https://id.twitch.tv/oauth2/token`, { method: 'POST',
                                                                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                                                                    body: new URLSearchParams(refreshRequestBody) }
        )).then(async (res) => {

            const refreshedAccessToken: UATRefreshResponse & { channel_id: string } = await res.json()

            if(isUATRefreshResponse(refreshedAccessToken)) refresh_results_arr.push({
                    channel_id: token.channel_id,
                    refresh_token: refreshedAccessToken.refresh_token,
                    scopes: JSON.stringify(refreshedAccessToken.scope),
                    access_token: refreshedAccessToken.access_token,
                    expires_in: refreshedAccessToken.expires_in,
                    obtainment_timestamp: Date.now(),
                    valid: true
                })
            else if(res.status === 401 || res.status === 400) {
                refresh_results_arr.push({ channel_id: token.channel_id,
                                            valid: false
                                            
                })
            }
        })
    }

    return refresh_results_arr

}

// For a given channel ID or array of channel IDs, clear out all Twitch token data from the database
async function clearUATs(channel_ids: string[] | string) {

    const updateResults = await twitchauthsql.clearUATsForUser(typeof channel_ids === 'string' ? [channel_ids] : channel_ids)
    console.log(`Invalidated Twitch token data for users: ${typeof channel_ids === 'string' ? channel_ids : JSON.stringify(channel_ids)}`)
    return updateResults

}

export async function fetchUAT(code: string): Promise<UAT> {

    const tokenRequest: UATGrantRequest = {
        client_id: `${twitchConfig.clientId}`,
        client_secret: `${twitchConfig.clientSecret}`,
        code: `${code}`,
        grant_type: 'authorization_code',
        redirect_uri: `https://${hostConfig.hostName}/slither/auth/oauth`
    }

    // Authorization Code grant flow. Send request only after response received from
    // https://id.twitch.tv/oauth2/authorize containing authorization code
    // Documentation for Authorization Code grant flow:
    // https://dev.twitch.tv/docs/authentication/getting-tokens-oauth/#authorization-code-grant-flow
    const twitchTokenResponse = await fetch(`https://id.twitch.tv/oauth2/token`, {
        method: 'POST',
        body: new URLSearchParams(tokenRequest)
    })

    return await twitchTokenResponse.json() as UAT
}

export async function validateUAT(access_token: string): Promise<string | undefined> {

    // Token validation documentation:
    // https://dev.twitch.tv/docs/authentication/validate-tokens/
    return await fetch(`https://id.twitch.tv/oauth2/validate`,
                        { method: 'GET',
                            headers: { Authorization: `OAuth ${access_token}` } 
                        }
    ).then(async (res) => {

        return (await res.json()).user_id as string

    }).catch((validation_err) => {

        console.log(`Error during immediate post-OAuth token validation: ${JSON.stringify(validation_err)}`)
        return undefined

    })

}

export async function registerTwitchUser(twitchTokenData: UAT, userID: string, obtainmentTimestamp: number): Promise<InsertResult[] | void> {

    // If the user already has a twitch access / refresh token recorded in our database, send a revocation request to Twitch
    const oldAccessToken = await twitchauthsql.getUATForUser(userID)
    if(oldAccessToken) {

        await fetch(`https://id.twitch.tv/oauth2/revoke`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                client_id: twitchConfig.clientId,
                token: oldAccessToken
            })
        })

    }

    return await twitchauthsql.upsertUsers({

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

export * as default from './twitchauth.js'