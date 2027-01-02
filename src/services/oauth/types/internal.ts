

export type AATValidationData = {
    client_id: string
    expires_at: number
}

export function isAATValidationData(obj: unknown): obj is AATValidationData {
    return (
        typeof obj === 'object' && obj !== null
        && 'client_id' in obj && typeof obj.client_id === 'string'
        && 'expires_at' in obj && typeof obj.expires_at === 'number'
    )
}

export type AATValidationFailure = {
    status: 401
    message: 'invalid access token' | 'missing authorization token'
}

export function isAATValidationFailure(obj: unknown): obj is AATValidationFailure {
    return (
        typeof obj === 'object' && obj !== null
        && 'status' in obj && obj.status === 401
        && 'message' in obj
            && (obj.message === 'invalid access token'
             || obj.message === 'missing authorization token')
    )
}

export type UATValidationData = {
    client_id: string
    login: string
    user_id: string
    expires_at: number
    scopes: string[]
}

export function isUATValidationData(obj: unknown): obj is UATValidationData {
    return (
        typeof obj === 'object' && obj !== null
        && 'client_id' in obj && typeof obj.client_id === 'string'
        && 'login' in obj && typeof obj.login === 'string'
        && 'user_id' in obj && typeof obj.user_id === 'string'
        && 'expires_at' in obj && typeof obj.expires_at === 'string'
        && 'scopes' in obj 
            && Array.isArray(obj.scopes)
            && obj.scopes.every((item) => typeof item === 'string')
    )
}

export type UATValidationFailure = {
    status: 401
    message: 'invalid access token' | 'missing authorization token'
}

export function isUATValidationFailure(obj: unknown): obj is UATValidationFailure {
    return (
        typeof obj === 'object' && obj !== null
        && 'status' in obj && obj.status === 401
        && 'message' in obj
            && (obj.message === 'invalid access token'
             || obj.message === 'missing authorization token')
    )
}

export type UATRefreshData = {
    access_token: string
    refresh_token: string
    scope: string[]
    token_type: 'bearer'
    expires_at: number
}

export function isUATRefreshData(obj: unknown): obj is UATRefreshData {
    return (
        typeof obj === 'object' && obj !== null
        && 'access_token' in obj && typeof obj.access_token === 'string'
        && 'refresh_token' in obj && typeof obj.refresh_token === 'string'
        && 'scopes' in obj && Array.isArray(obj.scopes)
            && obj.scopes.every((item) => typeof item === 'string')
        && 'token_type' in obj && obj.token_type === 'bearer'
        && 'expires_at' in obj && typeof obj.expires_at === 'number'
    )
}

export type UATRefreshFailure = {
    error: 'Bad Request',
    status: 400,
    message: 'Invalid refresh token'
}

export function isUATRefreshFailure(obj: unknown): obj is UATRefreshFailure {
    return (
        typeof obj === 'object' && obj !== null
    )
}

export type UAT = {
    access_token: string
    expires_at: number
    refresh_token: string
    token_type: 'bearer'
    channel_id: string
}

export function isUAT(obj: unknown): obj is UAT {
    return (
        typeof obj === 'object' && obj !== null
        && 'access_token' in obj && typeof obj.access_token === 'string'
        && 'expires_at' in obj && typeof obj.expires_at === 'number'
        && 'refresh_token' in obj && typeof obj.refresh_token === 'string'
        && 'token_type' in obj && obj.token_type === 'bearer'
        && 'channel_id' in obj && typeof obj.channel_id === 'string'
    )
}

export type AAT = {
    access_token: string
    expires_at: number
    token_type: 'bearer'
}

export function isAAT(obj: unknown): obj is AAT {
    if(!obj) return false
    
    return (
        typeof obj === 'object' && obj !== null
        && 'access_token' in obj && typeof obj.access_token === 'string'
        && 'expires_at' in obj && typeof obj.expires_at === 'number'
        && 'token_type' in obj && obj.token_type === 'bearer'
    )    
}

export type UATTokenPair = {
    access_token: string | null
    refresh_token: string
    channel_id: string
    expires_at: number
}

// export function isUATTokenPair(obj: unknown): obj is UATTokenPair {

// }