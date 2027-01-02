import { RequestHandler } from 'express'

import { TwitchOAuth } from '../services/oauth/classes/twitch.js'

// Internal TS types and runtime type guards
import { isOAuthRedirectSuccessQuery, isOAuthRedirectErrorQuery  } from '../services/oauth/types/http.js'

/**
 * Receive auth code from Twitch along with a state value which this function attempts to verify.
 * If successful, calls the next Express funtion.
 * Otherwise, sends a 204 response and prints an error to server console.
 * 
 * @param req - Express request object. Its query contain a valid 'state' property.
 * @param res - Express response object.
 * @param next - Next function in the Express middleware chain
 */
export const verifyTwitchOAuthRedirect: RequestHandler = (req, res, next) => {
    
        if(!('state' in req.query) || typeof req.query['state'] !== 'string') {

            console.error(`Request received at GET /auth/oauth without valid state param`)
            res.sendStatus(204)

        } else if(isOAuthRedirectErrorQuery(req.query)) {

            console.error(`OAuth Error received from Twitch: ${JSON.stringify(req.query)}`)
            res.sendStatus(204)

        } else if(!isOAuthRedirectSuccessQuery(req.query)) {

            console.error(`Received a call to GET /slither/oauth that was neither an error nor an auth code. Query: ${JSON.stringify(req.query)}`)
            res.sendStatus(204)

        } else if(!TwitchOAuth.verifyState(req.query['state'])) {

            // TODO: Elevate error as a security risk
            console.error(`Received a Twitch OAuth code with an invalid state value: ${req.query['state']}. Rejecting request.`)
            res.sendStatus(204)
            
        } else {

            next()

        }
}