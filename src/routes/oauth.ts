// External modules
import express from 'express'

// Middleware
import { verifyTwitchOAuthRedirect } from '../middleware/twitchauth.js'

// Internal logic modules
import { accessTokenExchange, registerTwitchUserOAuth, registerSlitherUser } from '../services/oauth/oauth.js'
import { addSlitherTokenCookie, signSlitherToken } from '../services/slitherauth.js'
import { GoogleOAuth } from '../services/oauth/classes/google.js'
import { TwitchOAuth } from '../services/oauth/classes/twitch.js'

// Router to export
const oauthRouter = express.Router()

/**
 * **GET /slither/oauth/twitch/start**
 * 
 * Redirects the user to Twitch's OAuth system to authorize application scopes for Slither to use to 
 * perform its functionality. If the user successfully grants permission, Twitch will send a request to 
 * GET /slither/auth/twitch/oauth/token with an authorization code parameter which can then be exchanged
 * for an access token and related user data.
 * 
 * @route GET /slither/oauth/twitch/start
 * @param _req - Express request (unused)
 * @param res - Express response used to redirect the user to Twitch's OAuth2 endpoint
 */
oauthRouter.get('/twitch/start', (_req, res) => {

	res.redirect(TwitchOAuth.getAuthUrl())

})

// Twitch OAuth redirect endpoint. When the user logs into Twitch and authorizes slitherbot to access their Twitch account resources
// pursuant to using the link on auth.ejs (usually at /slither/home), Twitch servers will hit /slither/oauth/twitch/token with an auth code.
// We should send this auth code to Twitch's OAuth system after which we will receive the
// User Access Token in the body of a response. Insert or update the token into the database to allow the user
// to use this app's features. Finally, redirect the user to SlitherBot's home page.

/**
 * **GET /slither/oauth/twitch/token**
 * 
 * Twitch OAuth redirect URI. A valid request from Twitch will contain an authorization code which
 * can be exchanged for a User Access Token. Route will fetch this token from the Twitch OAuth API
 * and store it in DB, then will issue secure auth browser cookies to the user and redirect to home.
 * 
 * @route GET /slither/oauth/twitch/token
 * @param req - Express request including a `code` property in its query.
 * @param res - Express response. Adds auth cookies and redirects the user to the Slither home page.
 */
oauthRouter.get('/twitch/token', verifyTwitchOAuthRedirect,  async (req, res) => {

	// TODO: User might not be new. Review auth logic to see if additional checks are required, and at least update this method's
	// name to be more semantic with the logic of the application.
	const userToken = await accessTokenExchange(req.query[`code`] as string)
	if(!userToken) return res.sendStatus(204)

	// Store Twitch access tokens in the database. This function will print a log message to the console in case of a DB error.
	// Also if we already have an old user access token, be a good client and send a revocation request to Twitch
	// We have already received and validated the access tokens as part of the OAuth flow so in the event of an error, keep going.
	await registerTwitchUserOAuth(userToken) // Ensure DB integrity w.r.t. Twitch OAuth data

	// Now register the user with Slither. If the user's twitch ID is already mapped to an alerts token, treat this as a simple login
	// and move on to issuing cookies
	await registerSlitherUser(userToken.channel_id) // EventSub Event Registration and EventAlerts token creation

	// To this point, we have acquired Twitch tokens for the given user. Sign our Slither authentication tokens and issue cookies.
	const signedRefreshToken = await signSlitherToken(userToken.channel_id, 'refresh')
	const signedAccessToken = await signSlitherToken(userToken.channel_id, 'access')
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