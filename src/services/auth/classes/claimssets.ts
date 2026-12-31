import crypto from 'crypto'
import { hostConfig } from '../../../config.js'
import { SlitherTokenType } from '../types/tokentypes.js'

/**
 * A base class representing a JWT claims set for any token issued by Slither.
 * Use a derived class to create a claims set for an applicable use case.
 */
class SlitherTokenClaimsSetBase {

    [x: string]: unknown
    public readonly iss: string
    public readonly sub: string
    public readonly aud: string
    public readonly iat: number
    public readonly exp: number
    public readonly sid: string
    public readonly typ: string
    
    #jti: string

    constructor(userId: string, aud: string, lifetime: number, token: string, familyId: string, tokenType: SlitherTokenType) {

        this.iss = `https://${hostConfig.hostName}`
        this.sub = userId
        this.aud = aud
        this.iat = Date.now()
        this.exp = this.iat + lifetime
        this.sid = familyId
        this.typ = tokenType

        this.#jti = token

    }

    getJTI(): string {
        return this.#jti
    }

    regenerateJTI() {
        this.#jti = createToken()
    }

    hashJTI(): string {
        return hashToken(this.#jti)
    }

}

/**
 * 
 */
export class RefreshTokenClaimsSet extends SlitherTokenClaimsSetBase {

    constructor(userId: string, familyId: string) {

        const allowedRefreshEndpoint = `https://${hostConfig.hostName}/slither/auth/refresh`
        const refreshTokenLifetime = (1000 * 60 * 60 * 24 * 30) // 30 days
        const refreshToken = createToken()

        super(
            userId, 
            allowedRefreshEndpoint, 
            refreshTokenLifetime, 
            refreshToken, 
            familyId,
            'refresh'
        )

    }

}

/**
 * Generates a random hex string of length 32
 * @returns The generated hex string
 */
function createToken(): string {

    return crypto.randomBytes(16).toString('hex')

}

/**
 * Hashes a string using SHA-256 algorithm and then returns the result
 * @param token The token to be hashed
 * @returns The result of the SHA-256 hash
 */
function hashToken(token: string): string {

    return crypto.hash('sha256', token)

}