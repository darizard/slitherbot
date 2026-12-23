// External modules
import express from 'express'
import bodyParser from 'body-parser'

// Internal logic modules
import { addSlitherTokenCookie, signSlitherToken, verifySlitherToken } from '../services/slitherauth.js'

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

