import { twitchConfig } from '../../config.js'

import type { AAT, AATValidationResponse, AATValidationErrorResponse } from '../../types/authtypes.js'
import { isAAT, isAATValidationResponse, isAATValidationErrorResponse } from '../../types/authtypes.js'

/**
 * Sends a POST request containing the Twitch OAuth2 client ID and client secret 
 * to https://id.twitch.tv/oauth2/token.
 * @returns {Promise<AAT|undefined>} App Access Token object if successful,
 * otherwise undefined
 */
export async function fetchNewAAT(): Promise<AAT | undefined> {

    // Client Credentials grant flow API request:
    // https://dev.twitch.tv/docs/authentication/getting-tokens-oauth/#client-credentials-grant-flow
    return await fetch(`https://id.twitch.tv/oauth2/token`, {
        method: 'POST',
        body: new URLSearchParams({ client_id: twitchConfig.clientId,
                                    client_secret: twitchConfig.clientSecret,
                                    grant_type: 'client_credentials'})
    }).then(async (res) => {

        if(!res.ok) return undefined
        
        const resJson: AAT = await res.json()
        if(!isAAT(resJson)) return undefined
        
        resJson.obtainment_timestamp = Date.now() / 1000
        return resJson
        
    })

}

/**
 * Sends a GET request containing Slither's App Access Token in the Authorization header to
 * https://id.twitch.tv/oauth2/validate.
 * @returns {Promise<authtypes.AAT>|undefined} ValidatedApp Access Token object if 
 * successful, otherwise undefined
 */
export async function validateAAT(appToken: AAT): Promise<AAT | undefined> {

    // Token validation documentation:
    // https://dev.twitch.tv/docs/authentication/validate-tokens/
    const appTokenInfo = await fetch(new Request(`https://id.twitch.tv/oauth2/validate`, 
                                                { method: 'GET',
                                                    headers: { Authorization: `OAuth ${appToken.access_token}` }
                                                }
    )).then(async (res) => {

        const validationResponse = await res.json()
        if(res.ok) return validationResponse as AATValidationResponse
        console.log(`Validation response not ok: ${JSON.stringify(validationResponse)}`)
        return validationResponse as AATValidationErrorResponse

    })

    if(isAATValidationResponse(appTokenInfo)) return appToken
    if(isAATValidationErrorResponse(appTokenInfo)) return

    // TODO: Logging pass
    console.log(`Unexpected response received from Twitch Auth Token Validation endpoint: ${JSON.stringify(appTokenInfo)}`)

}