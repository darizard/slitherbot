import crypto from 'crypto'

export function createToken(): string {

    return crypto.randomBytes(16).toString('hex')

}

export function hashToken(token: string): string {

    return crypto.hash('sha256', token)

}