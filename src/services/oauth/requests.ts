import { twitchConfig } from '../../config.js'

import { TwitchOAuth } from './classes/twitch.js'

import { TokenValidationResponseError, TokenRefreshResponseError } from '../errors/twitchApiErrors.js'

import type { AATGrantSuccessResponse,
              UATGrantRequest, UATGrantSuccessResponse,
              UATRefreshRequest, TokenValidationResponse,
              TokenRevokeErrorResponse } from './types/http.js'
import { isTokenValidationSuccessResponse, isTokenValidationErrorResponse,
         validationSuccessResponseIsUAT, validationSuccessResponseIsAAT,
         validationErrorResponseIsUAT, validationErrorResponseIsAAT,
         isAATGrantSuccessResponse,
         isUATGrantSuccessResponse,
         isUATRefreshSuccessResponse, isUATRefreshErrorResponse,
         isTokenRevokeErrorResponse } from './types/http.js'

import type { AATValidationData, AATValidationFailure,
              UATValidationData, UATValidationFailure,
              UATRefreshData, UATRefreshFailure } from './types/internal.js'

/**
 * Obtain new App Access Token for Slither. Sends a POST request containing the
 * Twitch OAuth2 client ID and client secret to POST https://id.twitch.tv/oauth2/token.
 * @returns {Promise<AATGrantSuccessResponse | undefined>} App Access Token object if successful,
 * otherwise undefined
 */
export async function fetchNewAAT(): Promise<AATGrantSuccessResponse | undefined> {

    // Client Credentials grant flow API request:
    // https://dev.twitch.tv/docs/authentication/getting-tokens-oauth/#client-credentials-grant-flow
    return await fetch(`https://id.twitch.tv/oauth2/token`, {
        method: 'POST',
        body: new URLSearchParams({ client_id: twitchConfig.clientId,
                                    client_secret: twitchConfig.clientSecret,
                                    grant_type: 'client_credentials'})
    }).then(async (res) => {

        if(!res.ok) return undefined
        
        const resJson: AATGrantSuccessResponse = await res.json()
        if(!isAATGrantSuccessResponse(resJson)) return undefined
        
        return resJson
        
    })

}

/**
 * Validate Slither's existing App Access Token.
 * @param {string} accessToken - The access token to validate
 * @returns Validation data if successful, Failure data if unsuccessful
 * @throws {@link TokenValidationError} if an unexpected response was received
 */
export async function validateAAT(accessToken: string): 
    Promise<AATValidationData | AATValidationFailure> {

    const apiResponse = await validateAccessToken(accessToken)

    // Ensure that the response is of an expected shape. For now,
    // the http response shapes match our data and failure types
    if(isTokenValidationSuccessResponse(apiResponse) 
        && validationSuccessResponseIsAAT(apiResponse)) {
            const expiresAt = Math.floor(Date.now() / 1000) + apiResponse.expires_in
            return {
                client_id: apiResponse.client_id,
                expires_at: expiresAt
            }
    }
    
    if(isTokenValidationErrorResponse(apiResponse) 
        && validationErrorResponseIsAAT(apiResponse))
            return apiResponse

    throw new TokenValidationResponseError(apiResponse)
    
}

export async function fetchNewUAT(authCode: string): Promise<UATGrantSuccessResponse | undefined> {

    const apiRequest: UATGrantRequest = {
        client_id: `${twitchConfig.clientId}`,
        client_secret: `${twitchConfig.clientSecret}`,
        code: `${authCode}`,
        grant_type: 'authorization_code',
        redirect_uri: TwitchOAuth.getAuthRedirectUri()
    }

    return await fetch(`https://id.twitch.tv/oauth2/token`, {
        method: 'POST',
        body: new URLSearchParams(apiRequest)
    }).then(async (res) => {

        const twitchResponse = await res.json()
        return isUATGrantSuccessResponse(twitchResponse) ? twitchResponse : undefined

    })

}

/**
 * Validate an existing User Access Token for an OAuth-authenticated Slither user.
 * @param accessToken - The access token to validate
 * @returns Validation data if successful, Failure data if unsuccessful
 * @throws {@link TokenValidationError} if an unexpected response was received
 */
export async function validateUAT(accessToken: string): 
    Promise<UATValidationData | UATValidationFailure> {

    const apiResponse = await validateAccessToken(accessToken)

    // Ensure that the response is of an expected shape. For now,
    // the http response shapes match our data and failure types
    if(isTokenValidationSuccessResponse(apiResponse) 
        && validationSuccessResponseIsUAT(apiResponse)) {
            const expiresAt = Math.floor(Date.now() / 1000) + apiResponse.expires_in
            return {
                client_id: apiResponse.client_id,
                login: apiResponse.login,
                user_id: apiResponse.user_id,
                expires_at: expiresAt,
                scopes: apiResponse.scopes
            }
        }
    
    if(isTokenValidationErrorResponse(apiResponse) 
        && validationErrorResponseIsUAT(apiResponse))
            return apiResponse as UATValidationFailure

    throw new TokenValidationResponseError(apiResponse)

}

/**
 * Validate an OAuth2 access token via the Twitch API endpoint GET https://id.twitch.tv/oauth2/validate.
 * Helper method for validating User Access Tokens and App Access Tokens
 * @param accessToken - The access token to validate
 * @returns the Twitch API response object.
 * @throws {@link TokenValidationError} if an unexpected response was received
*/
async function validateAccessToken(accessToken: string): Promise<TokenValidationResponse> {

    return await fetch(new Request(`https://id.twitch.tv/oauth2/validate`,
                { method: 'GET',
                    headers: { Authorization: `OAuth ${accessToken}` } 
                }
    )).then(async (res) => {

        const twitchResponse = await res.json()
        if(isTokenValidationErrorResponse(twitchResponse) || isTokenValidationSuccessResponse(twitchResponse)) {
            return twitchResponse
        } else {
            throw new TokenValidationResponseError(twitchResponse)
        }
    })

}

/**
 * Refresh an OAuth2 User Access Token via the Twitch API endpoint POST https://id.twitch.tv/oauth2/token.
 * Helper method for refreshing User Access Tokens (NOTE: App Access Tokens cannot be refreshed)
 * @param {string} refreshToken - The refresh token to provide to the Twitch API
 * @returns {Promise<UATRefreshSuccessResponse | UATRefreshErrorResponse | undefined>} - The Twitch API response,
 * or undefined if an unexpected response was received.
 */
export async function refreshUAT(refreshToken: string): Promise<UATRefreshData | UATRefreshFailure> {

    const refreshRequestBody: UATRefreshRequest = {
        client_id: twitchConfig.clientId,
        client_secret: twitchConfig.clientSecret,
        refresh_token: encodeURIComponent(refreshToken),
        grant_type: 'refresh_token'
    }

    // Refreshing Access Tokens documentation at:
    // https://dev.twitch.tv/docs/authentication/refresh-tokens/
    return await fetch(new Request(`https://id.twitch.tv/oauth2/token`, { method: 'POST',
                                                                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                                                                body: new URLSearchParams(refreshRequestBody) }
    )).then(async (res) => {

        const apiResponse = await res.json()

        // Ensure that the response is of an expected shape. For now,
        // the http response shapes match our data and failure types

        if(isUATRefreshSuccessResponse(apiResponse)) {
            const expiresAt = Math.floor(Date.now() / 1000) + apiResponse.expires_in
            return {
                access_token: apiResponse.access_token,
                refresh_token: apiResponse.refresh_token,
                token_type: apiResponse.token_type,
                scope: apiResponse.scope,
                expires_at: expiresAt
            }
        }
        if(isUATRefreshErrorResponse(apiResponse)) {
            return apiResponse
        } else {
            throw new TokenRefreshResponseError(`Received unexpected response from Twitch at their UAT Refresh endpoint: ${JSON.stringify(apiResponse)}`)
        }
    })
}

/**
 * Revoke an OAuth2 Access Token via the Twitch API endpoint at POST https://id.twitch.tv/oauth2/revoke.
 * Twitch API documentation: https://dev.twitch.tv/docs/authentication/revoke-tokens
 * @param {string} token - The access token to be revoked
 * @returns {Promise<TokenRevokeErrorResponse|void>} - An Error response if the request failed in a documented way,
 * or void if the request was successful. Also returns void if the request failed in an unexpected way, but if it
 * does, it also prints an error message.
 */
export async function revokeAccessToken(token: string): Promise<TokenRevokeErrorResponse | void> {
        return await fetch(`https://id.twitch.tv/oauth2/revoke`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                client_id: twitchConfig.clientId,
                token: token
            })
        }).then(async (res) => {

            const twitchResponse = await res.json()
            if(res.ok) return
            if(isTokenRevokeErrorResponse(twitchResponse)) return twitchResponse

            console.error(`Received unexpected response from Twitch at their Token Revocation endpoint: ${JSON.stringify(twitchResponse)}`)
            return

        })
}