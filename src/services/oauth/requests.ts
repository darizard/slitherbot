import { twitchConfig } from '../../config.js'

import { TwitchOAuth } from './classes/twitch.js'

import type { AATGrantSuccessResponse, 
              AATValidationSuccessResponse, AATValidationErrorResponse, 
              UATGrantRequest, UATGrantSuccessResponse,
              UATValidationSuccessResponse, UATValidationErrorResponse,
              UATRefreshRequest, UATRefreshSuccessResponse, UATRefreshErrorResponse,
              TokenValidationSuccessResponse, TokenValidationErrorResponse,
              TokenRevokeErrorResponse } from './types.js'
import { isTokenValidationSuccessResponse, isTokenValidationErrorResponse,
         isAATGrantSuccessResponse,
         isAATValidationSuccessResponse, isAATValidationErrorResponse,
         isUATGrantSuccessResponse,
         isUATValidationSuccessResponse, isUATValidationErrorResponse,
         isUATRefreshSuccessResponse, isUATRefreshErrorResponse,
         isTokenRevokeErrorResponse } from './types.js'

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

type AATValidationResponse = AATValidationSuccessResponse | AATValidationErrorResponse

/**
 * Validate Slither's existing App Access Token.
 * @param {string} accessToken - The access token to validate
 * @returns {Promise<AATValidationResponse | undefined>} - The Twitch API response object:
 * AATValidationSuccessResponse if validation successful,
 * AATVAlidationErrorResponse if validation failed,
 * or undefined an unexpected response was received
 */
export async function validateAAT(accessToken: string): Promise<AATValidationResponse | undefined> {

    const apiResponse = await validateAccessToken(accessToken)

    if(!apiResponse) return undefined
    if(isAATValidationErrorResponse(apiResponse) || isAATValidationSuccessResponse(apiResponse)) return apiResponse

    console.error(`AAT validation successful, but received an unexpected response object! `,
                  `Are you calling the correct method?`)
    return undefined
    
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

type UATValidationResponse = UATValidationSuccessResponse | UATValidationErrorResponse

/**
 * Validate an existing User Access Token for an OAuth-authenticated Slither user.
 * @param {string} accessToken - The access token to validate
 * @returns {Promise<UATValidationResponse | undefined>} - The Twitch API response object:
 * UATValidationSuccessResponse if validation successful,
 * UATVAlidationErrorResponse if validation failed,
 * or undefined an unexpected response was received
 */
export async function validateUAT(accessToken: string): Promise<UATValidationResponse | undefined> {

    const apiResponse = await validateAccessToken(accessToken)

    if(!apiResponse) return undefined
    if(isUATValidationErrorResponse(apiResponse) || isUATValidationSuccessResponse(apiResponse)) return apiResponse

    console.error(`UAT validation successful, but received an unexpected response object! `,
                  `Are you calling the correct method?`)
    return undefined
    
}

type ValidationResponse = TokenValidationSuccessResponse | TokenValidationErrorResponse

/**
 * Validate an OAuth2 access token via the Twitch API endpoint GET https://id.twitch.tv/oauth2/validate.
 * Helper method for validating User Access Tokens and App Access Tokens
 * @param {string} accessToken - The access token to validate
 * @returns {Promise<ValidationResponse | undefined>} - The Twitch API response object,
 * or undefined if an unexpected response was received.
*/
async function validateAccessToken(accessToken: string): Promise<ValidationResponse | undefined> {

    return await fetch(new Request(`https://id.twitch.tv/oauth2/validate`,
                { method: 'GET',
                    headers: { Authorization: `OAuth ${accessToken}` } 
                }
    )).then(async (res) => {

        const twitchResponse = await res.json()
        if(isTokenValidationErrorResponse(twitchResponse) || isTokenValidationSuccessResponse(twitchResponse)) {
            return twitchResponse
        } else {
            console.error(`Received unexpected response from Twitch at their Access Token Validation endpoint: ${JSON.stringify(twitchResponse)}`)
            return undefined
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
export async function refreshUAT(refreshToken: string): Promise<UATRefreshSuccessResponse | UATRefreshErrorResponse | undefined> {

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

        const twitchResponse = await res.json()
        if(isUATRefreshSuccessResponse(twitchResponse) || isUATRefreshErrorResponse(twitchResponse)) {

            return twitchResponse
                        
        } else {
            console.error(`Received unexpected response from Twitch at their UAT Refresh endpoint: ${JSON.stringify(twitchResponse)}`)
            return undefined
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