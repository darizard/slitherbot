/**********************************************************************************************************************
 * Handles SlitherBot authentication functionality, including access token retrieval and refresh.
 **********************************************************************************************************************/

import type { Response } from 'express'
import { SignJWT, jwtVerify } from 'jose'

import { getSecret } from './secrets.js'

import type { SlitherTokenType } from '../types/authtypes.js'

// Issue an access token based on the provided SlitherBot refresh token
export async function refreshSlitherAccessToken(refreshToken: string): Promise<{ accessToken: string | undefined, userId: string } | undefined> {

    const userId = await verifyRefreshToken(refreshToken)
    if(!userId) return

    const accessToken = await signSlitherToken(userId, 'access')

    return { accessToken: accessToken, userId: userId }
    
}

export async function signAccessToken(userId: string): Promise<string | undefined> {

    return await signSlitherToken(userId, 'access')

}

export async function signRefreshToken(userId: string): Promise<string | undefined> {

    return await signSlitherToken(userId, 'refresh')

}

export async function signAlertsToken(userId: string): Promise<string | undefined> {

    return await signSlitherToken(userId, 'alerts')

}

async function signSlitherToken(userId: string, tokenType: SlitherTokenType): Promise<string | undefined> {

    const secret = getSecret(tokenType)
    if(!secret) {
        console.error(`Invalid tokenType for signing: ${tokenType}`)
        return
    }

    const maxAge = (() => {
        switch(tokenType) {
            case 'access':
                return '15min' // 15 minute access token
            case 'refresh':
                return '400day' // 400 day refresh token
            case 'alerts':
                return '10min' // 10 minute alerts connection token
            default:
                console.error(`Invalid token type for signing: ${tokenType satisfies never}`)
                return '0sec'
        }
    })()

    return await new SignJWT({ user_id: userId, token_type: tokenType})
                    .setProtectedHeader({alg: 'HS256'})
                    .setIssuedAt()
                    .setExpirationTime(maxAge)
                    .sign(secret)

}

export async function verifyAccessToken(userId: string): Promise<string | undefined> {

    return await verifySlitherToken(userId, 'access')

}

export async function verifyRefreshToken(userId: string): Promise<string | undefined> {

    return await verifySlitherToken(userId, 'refresh')

}

export async function verifyAlertsToken(userId: string): Promise<string | undefined> {

    return await verifySlitherToken(userId, 'alerts')

}

async function verifySlitherToken(token: string, tokenType: SlitherTokenType): Promise<string | undefined> {

    const secret = getSecret(tokenType)
    if(!secret) {
        console.error(`Invalid tokenType for verification: ${tokenType}`)
        return
    }

    try {

        const jwtVerificationResult = await jwtVerify(token, secret)
        if(jwtVerificationResult.payload['token_type'] !== tokenType)
            { throw new Error(`Token type mismatch. Token type expected: ${tokenType}; token type received: ${jwtVerificationResult.payload['token_type']}`) }

        return jwtVerificationResult.payload['user_id'] as string

    } catch (err) {

        return

    }

}

export function addSlitherTokenCookie(res: Response, token: string | undefined, tokenType: SlitherTokenType): void {

    let maxAge: number
    let cookieKey: string

    switch(tokenType) {
        case 'access':
            cookieKey = 'access_token'
            maxAge = 1000 * 60 * 15 // 15 minutes
            break
        case 'refresh':
            cookieKey = 'refresh_token'
            maxAge = 1000 * 60 * 60 * 24 * 400 // 400 days
            break
        case 'alerts': // don't use cookies for alerts tokens
            cookieKey = ''
            maxAge = 0
            break
        default:
            cookieKey = ''
            maxAge = 0
            console.error(`Invalid token type requested for cookie issuance: ${tokenType satisfies never}`)
    }

    res.cookie(cookieKey, token, { 
        
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        maxAge: maxAge

    })

}

// TODO: Implement refresh token rotation!
// function rotateSlitherRefreshToken(token: string): string {

//     return ''

// }

export * as default from './slitherauth.js'