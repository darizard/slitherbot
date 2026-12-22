import fs from 'fs'

import { appConfig } from '../../config.js'

import { getAccessTokenFromAuthCode, upsertUserOAuth } from '../oauth/oauth.js'
import { validateUAT } from '../oauth/requests.js'
import { isUATValidationErrorResponse } from '../oauth/types.js'

import { createAlertsToken } from '../../services/eventalertsclient.js'
import { subToEvent } from '../../services/eventsubclient.js'

import { getSubscriptionsForUsers } from '../../db/queries/eventsub.js'
import { setLoginRequired } from '../../db/queries/slitherauth.js'

import { SlitherEventSub as EvtSub } from '../../classes/eventsub.js'

export async function setupNewUser(twitchAuthCode: string): Promise<string | undefined> {

    // We have received an Authorization Code from Twitch that we can use to obtain a User Access Token for a user wanting to use
    // SlitherBot. We can send our response to Twitch. POST the auth code to https://id.twitch.tv/oauth2/token with query params:
    // { client_id, client_secret, code, grant_type, redirect_uri }
    const twitchTokenData = await getAccessTokenFromAuthCode(twitchAuthCode)
    if(!twitchTokenData) return undefined

    // Immediately validate the access token to get the userID from Twitch
    const validationResponse = await validateUAT(twitchTokenData.access_token)
    if(!validationResponse || isUATValidationErrorResponse(validationResponse)) return undefined
    const twitchId = validationResponse.user_id
    
    // Store Twitch access tokens in the database. This function will print a log message to the console in case of a DB error.
    // Also if we already have an old user access token, be a good client and send a revocation request to Twitch
    // We have already received and validated the access tokens as part of the OAuth flow so in the event of an error, keep going.
    await upsertUserOAuth(twitchTokenData, twitchId)

    // Now register the user with Slither. If the user's twitch ID is already mapped to an alerts token, treat this as a simple login
    // and move on to issuing cookies
    await registerSlitherUser(twitchId)
    
    return twitchId
}

// Called as a follow-up to a completed twitch User Access Token OAuth flow. Need to add the user
// into the SlitherIDs table if necessary. Afterward, return a JWT containing the payload argument 
// signed with the secret from jwtConfig
async function registerSlitherUser(userId: string): Promise<void | null> {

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