// External modules
import express from 'express'
import bodyParser from 'body-parser'

// Middleware
import { verifyTwitchOAuthRedirect } from '../middleware/twitchauth.js'

// Internal logic modules
import { setupNewSlitherUser } from '../services/slitherauth.js'
import { addSlitherTokenCookie, signSlitherToken, verifySlitherToken } from '../services/slitherauth.js'
import { GoogleOAuth } from '../services/oauth/classes/google.js'
import { TwitchOAuth } from '../services/oauth/classes/twitch.js'

// JSON parsing Express middleware
const jsonParser = bodyParser.json()

// Router to export
const authRouter = express.Router()

// Issues a refreshed Slither access token to the user via a secure browser cookie, or if the refresh token is invalid,
// clears the auth token pair from the requester's browser
authRouter.post('/refresh', jsonParser, async (req, res) => {

	const refreshToken = req.cookies?.refresh_token
	if(!refreshToken) return res.status(401).json({error: `Refresh token not provided`})

	const userId = await verifySlitherToken(refreshToken, 'refresh')
	if(!userId) {

		res.clearCookie('access_token')
		res.clearCookie('refresh_token')
		return res.status(401).json({error: `Session expired`})

	}

	const accessToken = await signSlitherToken(userId, 'access')
	const newRefreshToken = await signSlitherToken(userId, 'refresh')
	if(!accessToken || !newRefreshToken) console.error(`attempt to sign access token using userId ${userId} failed in /auth/refresh`)

	addSlitherTokenCookie(res, accessToken, 'access')
	addSlitherTokenCookie(res, newRefreshToken, 'refresh')

	return res.sendStatus(204)

})

/**
 * **GET /slither/auth/google/oauth/code**
 * 
 * Redirects the user to Google's OAuth system to authorize Slither to view their Google identity for authentication.
 * If the user successfully grants permission through Google, Google will send a request to 
 * GET /slither/auth/google/oauth/redir with an authorization code in the parameters which can then be exchanged
 * for an access token and related user data.
 * 
 * @route GET /slither/auth/google/oauth/code
 * @param _req - Express request (unused)
 * @param res - Express response used to redirect the user to Google's OAuth2 endpoint
 */
authRouter.get('/google/oauth/code', (_req, res) => {

	res.redirect(GoogleOAuth.getAuthUrl())

})

authRouter.get('/google/oauth/redir', /*verifyGoogleOAuthRedirect,*/ async (_req, res) => {

	// TODO: Process the Google OAuth Redirect request with authorization code.
	// Verify that the state is valid.
	// Then POST to https://oauth2.googleapis.com/token to exchange the code for tokens.
	// Verify Google's id_token JWT incl. signature and its iss, exp, aud claims (middleware call).
	// Record the sub claim as the user's Google-based ID in the internal system.
	// Currently there is no need to record their email? Plan this.

})

// User has opted to authorize Slither to use their data and now we need to redirect them to Twitch's OAuth system
// for external authentication
authRouter.get('/twitch/oauth/code', (_req, res) => {

	res.redirect(TwitchOAuth.getAuthUrl())

})

// Twitch OAuth redirect endpoint. When the user logs into Twitch and authorizes slitherbot to access their Twitch account resources
// pursuant to using the link on auth.ejs (served by /slither/home), Twitch servers will hit /slither/oauth with an auth code.
// We should use the fetch() API to send this auth code to Twitch's OAuth system after which we will receive the
// User Access Token in the body of a response. Insert or update the token into the database to allow the user
// to use this app's features. Then we rediret the user to SlitherBot's home page.
authRouter.get('/twitch/oauth/redir', verifyTwitchOAuthRedirect,  async (req, res) => {

	// TODO: User might not be new. Review auth logic to see if additional checks are required, and at least update this method's
	// name to be more semantic with the logic of the application.
	const twitchId = await setupNewSlitherUser(req.query[`code`] as string)
	if(!twitchId) return res.sendStatus(204)

	// To this point, we have acquired Twitch tokens for the given user. Sign our Slither authentication tokens and issue cookies.
	const signedRefreshToken = await signSlitherToken(twitchId, 'refresh')
	const signedAccessToken = await signSlitherToken(twitchId, 'access')
	addSlitherTokenCookie(res, signedRefreshToken, 'refresh')
	addSlitherTokenCookie(res, signedAccessToken, 'access')

	return res.redirect(`/slither/home`)
})

// TODO: Bake this into the default route instead of having an /auth endpoint: If user logged in, redirect to home.
// 		 If user not logged in, do auth.
// Serves an auth page the asks the user to authorize Slither to access their Twitch data
authRouter.get('/', async (req, res) => {

	// If this returns a userID, the user is already logged in and should not be presented the auth view
	if(await verifySlitherToken(req.cookies?.access_token, 'access')) {
		return res.redirect('/slither/home')
	}

	const navItems: { label: string, href: string }[] = [{href: `/slither/logout`, label: 'Logout'}]

	res.render('slither/auth', {
		data: {
			navItems: JSON.stringify(navItems)
		}
	})

})

export default authRouter

