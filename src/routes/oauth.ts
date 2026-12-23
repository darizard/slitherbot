// External modules
import express from 'express'

// Middleware
import { verifyTwitchOAuthRedirect } from '../middleware/twitchauth.js'

// Internal logic modules
import { setupNewUser } from '../services/auth/operations.js'
import { addSlitherTokenCookie, signSlitherToken } from '../services/slitherauth.js'
import { GoogleOAuth } from '../services/oauth/classes/google.js'
import { TwitchOAuth } from '../services/oauth/classes/twitch.js'

// Router to export
const oauthRouter = express.Router()

// User has opted to authorize Slither to use their data and now we need to redirect them to Twitch's OAuth system
// for external authentication
oauthRouter.get('/twitch/start', (_req, res) => {

	res.redirect(TwitchOAuth.getAuthUrl())

})

// Twitch OAuth redirect endpoint. When the user logs into Twitch and authorizes slitherbot to access their Twitch account resources
// pursuant to using the link on auth.ejs (served by /slither/home), Twitch servers will hit /slither/oauth with an auth code.
// We should use the fetch() API to send this auth code to Twitch's OAuth system after which we will receive the
// User Access Token in the body of a response. Insert or update the token into the database to allow the user
// to use this app's features. Then we rediret the user to SlitherBot's home page.
oauthRouter.get('/twitch/token', verifyTwitchOAuthRedirect,  async (req, res) => {

	// TODO: User might not be new. Review auth logic to see if additional checks are required, and at least update this method's
	// name to be more semantic with the logic of the application.
	const twitchId = await setupNewUser(req.query[`code`] as string)
	if(!twitchId) return res.sendStatus(204)

	// To this point, we have acquired Twitch tokens for the given user. Sign our Slither authentication tokens and issue cookies.
	const signedRefreshToken = await signSlitherToken(twitchId, 'refresh')
	const signedAccessToken = await signSlitherToken(twitchId, 'access')
	addSlitherTokenCookie(res, signedRefreshToken, 'refresh')
	addSlitherTokenCookie(res, signedAccessToken, 'access')

	return res.redirect(`/slither/home`)
})

/**
 * **GET /slither/oauth/google/start**
 * 
 * Redirects the user to Google's OAuth system to authorize Slither to view their Google identity for authentication.
 * If the user successfully grants permission through Google, Google will send a request to 
 * GET /slither/auth/google/oauth/redir with an authorization code in the parameters which can then be exchanged
 * for an access token and related user data.
 * 
 * @route GET /slither/oauth/google/start
 * @param _req - Express request (unused)
 * @param res - Express response used to redirect the user to Google's OAuth2 endpoint
 */
oauthRouter.get('/google/start', (_req, res) => {

    res.redirect(GoogleOAuth.getAuthUrl())

})

oauthRouter.get('/google/token', /*verifyGoogleOAuthRedirect,*/ async (_req, res) => {

    // TODO: Process the Google OAuth Redirect request with authorization code.
    // Verify that the state is valid.
    // Then POST to https://oauth2.googleapis.com/token to exchange the code for tokens.
    // Verify Google's id_token JWT incl. signature and its iss, exp, aud claims (middleware call).
    // Record the sub claim as the user's Google-based ID in the internal system.
    // Currently there is no need to record their email? Plan this.

})

export default oauthRouter