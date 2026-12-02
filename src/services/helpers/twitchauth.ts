import { twitchConfig } from '../../config.js'

import authtypes from '../../types/authtypes.js'

/**
 * Sends a POST request containing the Twitch OAuth2 client ID and client secret 
 * to https://id.twitch.tv/oauth2/token.
 * @returns {Promise<authtypes.AAT|undefined>} App Access Token object if successful,
 * otherwise undefined
 */
export async function fetchNewAAT(): Promise<authtypes.AAT | undefined> {

    // Client Credentials grant flow API request:
    // https://dev.twitch.tv/docs/authentication/getting-tokens-oauth/#client-credentials-grant-flow
    return await fetch(`https://id.twitch.tv/oauth2/token`, {
        method: 'POST',
        body: new URLSearchParams({ client_id: twitchConfig.clientId,
                                    client_secret: twitchConfig.clientSecret,
                                    grant_type: 'client_credentials'})
    }).then(async (res) => {

        if(!res.ok) return undefined
        
        const resJson: authtypes.AAT = await res.json()
        if(!authtypes.isAAT(resJson)) return undefined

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
export async function validateAAT(appToken: authtypes.AAT): Promise<authtypes.AAT | undefined> {

    // Token validation documentation:
    // https://dev.twitch.tv/docs/authentication/validate-tokens/
    const appTokenInfo = await fetch(new Request(`https://id.twitch.tv/oauth2/validate`, 
                                                { method: 'GET',
                                                    headers: { Authorization: `OAuth ${appToken.access_token}` }
                                                }
    )).then(async (res) => {

        const validationResponse = await res.json()
        if(res.ok) return validationResponse as authtypes.AATValidationResponse
        console.log(`Validation response not ok: ${JSON.stringify(validationResponse)}`)
        return validationResponse as authtypes.TokenValidationErrorResponse

    })

    if(authtypes.isAATValidationResponse(appTokenInfo)) return appToken
    if(authtypes.isAATValidationErrorResponse(appTokenInfo)) return

    // TODO: Logging pass
    console.log(`Unexpected response received from Twitch Auth Token Validation endpoint: ${JSON.stringify(appTokenInfo)}`)

}