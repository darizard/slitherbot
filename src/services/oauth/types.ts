export type TokenValidationSuccessResponse = AATValidationSuccessResponse | UATValidationSuccessResponse

export function isTokenValidationSuccessResponse(obj: unknown): obj is TokenValidationSuccessResponse {

    return (isUATValidationSuccessResponse(obj) || isAATValidationSuccessResponse(obj))
    
}

export type TokenValidationErrorResponse = {
    status: 401,
    message: string
}

export function isTokenValidationErrorResponse(obj: unknown): obj is TokenValidationErrorResponse {
    return (
        typeof obj === 'object' && obj != null
        && 'message' in obj && typeof obj.message === 'string' 
        && obj.message.toLowerCase() === 'invalid access token'
        && 'status' in obj && obj.status === 401
    )
}

export type AAT = {
    access_token: string
    expires_in: number
    obtainment_timestamp: number
    token_type: 'bearer'
}

export function isAAT(obj: unknown): obj is AAT {
    if(!obj) return false
    
    return (
        typeof obj === 'object' && obj !== null
        && 'access_token' in obj && typeof obj.access_token === 'string'
        && 'expires_in' in obj && typeof obj.expires_in === 'number'
        && 'obtainment_timestamp' in obj && typeof obj.obtainment_timestamp === 'number'
        && 'token_type' in obj && obj.token_type === 'bearer'
    )    
}

export type AATGrantSuccessResponse = {
    access_token: string
    expires_in: number
    token_type: 'bearer'
}

export function isAATGrantSuccessResponse(obj: unknown): obj is AATGrantSuccessResponse {
    if(!obj) return false
    
    return (
        typeof obj === 'object' && obj !== null
        && 'access_token' in obj && typeof obj.access_token === 'string'
        && 'expires_in' in obj && typeof obj.expires_in === 'number'
        && 'token_type' in obj && obj.token_type === 'bearer'
    )    
}

export type AATValidationSuccessResponse = {
    client_id: string
    login: null
    scopes: null
    user_id: null
    expires_in: number
}

// When validating an app access token, Twitch returns { client_id: string, scopes: null, expires_in: number } in the response body
export function isAATValidationSuccessResponse(obj: unknown): obj is AATValidationSuccessResponse {
    return (
        typeof obj === 'object' && obj !== null
        && 'client_id' in obj && typeof obj.client_id === 'string'
        && 'scopes' in obj && obj.scopes === null
        && 'expires_in' in obj && typeof obj.expires_in === 'number'
    )
}

export type AATValidationErrorResponse = TokenValidationErrorResponse
export const isAATValidationErrorResponse = isTokenValidationErrorResponse

export type UATValidationSuccessResponse = {
    client_id: string
    login: string
    user_id: string
    expires_in: number
    scopes: string[]
}

export function isUATValidationSuccessResponse(obj: unknown): obj is UATValidationSuccessResponse {
    return (
        typeof obj === 'object' && obj !== null
        && 'client_id' in obj && typeof obj.client_id === 'string'
        && 'login' in obj && typeof obj.login === 'string'
        && 'user_id' in obj && typeof obj.user_id === 'string'
        && 'expires_in' in obj && typeof obj.expires_in === 'number'
        && 'scopes' in obj && Array.isArray(obj.scopes) && obj.scopes.every((item: string) => typeof item === 'string')
    )
}

export type UAT = {
    access_token: string
    expires_in: number
    obtainment_timestamp: number
    refresh_token: string
    scope: string[]
    token_type: 'bearer'
    channel_id: string
}

export function isUAT(obj: unknown): obj is UAT {
    return (
        typeof obj === 'object' && obj !== null
        && 'access_token' in obj && typeof obj.access_token === 'string'
        && 'expires_in' in obj && typeof obj.expires_in === 'number'
        && 'obtainment_timestamp' in obj && typeof obj.obtainment_timestamp === 'number'
        && 'refresh_token' in obj && typeof obj.refresh_token === 'string'
        && 'scope' in obj && Array.isArray(obj.scope) && obj.scope.every(item => typeof item === 'string')
        && 'token_type' in obj && obj.token_type === 'bearer'
        && 'channel_id' in obj && typeof obj.channel_id === 'string'
    )
}

export type UATValidationErrorResponse = TokenValidationErrorResponse
export const isUATValidationErrorResponse = isTokenValidationErrorResponse

export type UATGrantRequest = {
    client_id: string
    client_secret: string
    code: string
    grant_type: 'authorization_code'
    redirect_uri: string
}

export function isUATGrantRequest(obj: unknown): obj is UATGrantRequest {
    return (
        typeof obj === 'object' && obj !== null
        && 'client_id' in obj && typeof obj.client_id === 'string'
        && 'client_secret' in obj && typeof obj.client_secret === 'string'
        && 'code' in obj && typeof obj.code === 'string'
        && 'grant_type' in obj && obj.grant_type === 'authorization_code'
        && 'redirect_uri' in obj && typeof obj.redirect_uri === 'string' && isValidHttpsUrl(obj.redirect_uri)
    )
}

export type UATGrantSuccessResponse = {
    access_token: string
    expires_in: number
    refresh_token: string
    scope: string[]
    token_type: 'bearer'
}

export function isUATGrantSuccessResponse(obj: unknown): obj is UATGrantSuccessResponse {
    return (
        typeof obj === 'object' && obj !== null
        && 'access_token' in obj && typeof obj.access_token === 'string'
        && 'expires_in' in obj && typeof obj.expires_in === 'number'
        && 'refresh_token' in obj && typeof obj.refresh_token === 'string'
        && 'scope' in obj && Array.isArray(obj.scope) && obj.scope.every((item: string) => typeof item === 'string')
        && 'token_type' in obj && obj.token_type === 'bearer'
    )
}

export type UATRefreshRequest = {
    client_id: string
    client_secret: string
    grant_type: 'refresh_token'
    refresh_token: string
}

export function isUATRefreshRequest(obj: unknown): obj is UATRefreshRequest {
    return (
        typeof obj === 'object' && obj !== null
        && 'client_id' in obj && typeof obj.client_id === 'string'
        && 'client_secret' in obj && typeof obj.client_secret === 'string'
        && 'grant_type' in obj && obj.grant_type === 'refresh_token'
        && 'refresh_token' in obj && typeof obj.refresh_token === 'string'
    )
}

export type UATRefreshSuccessResponse = {
    access_token: string
    refresh_token: string
    scope: string[]
    token_type: 'bearer'
    expires_in: number
}

export function isUATRefreshSuccessResponse(obj: unknown): obj is UATRefreshSuccessResponse {
    return (
        typeof obj === 'object' && obj !== null
        && 'access_token' in obj && typeof obj.access_token === 'string'
        && 'refresh_token' in obj && typeof obj.refresh_token === 'string'
        && 'scope' in obj && Array.isArray(obj.scope) && obj.scope.every(item => typeof item === 'string')
        && 'token_type' in obj && obj.token_type === 'bearer'
        && 'expires_in' in obj && (typeof obj.expires_in === 'number' || obj.expires_in === undefined)
    )
}

export type UATRefreshErrorResponse = {
    error: 'Bad Request',
    status: 400,
    message: 'Invalid refresh token'
}

export function isUATRefreshErrorResponse(obj: unknown): obj is UATRefreshErrorResponse {
    return (
        typeof obj === 'object' && obj !== null
        && 'error' in obj && obj.error === 'Bad Request'
        && 'status' in obj && obj.status === 400
        && 'message' in obj && obj.message === 'Invalid refresh token'
    )
}

export type TokenRevokeErrorResponse = {
    status: 400,
    message: 'Invalid token'
} | {
    status: 404,
    message: 'client does not exist'
}

export function isTokenRevokeErrorResponse(obj: unknown): obj is TokenRevokeErrorResponse {
    return (
        typeof obj === 'object' && obj !== null
        && 'status' in obj && typeof obj.status === 'number'
        && 'message' in obj && typeof obj.status === 'string'
        && ((obj.status === 400 && obj.message === 'token Invalid token')
         || (obj.status === 401 && obj.message === 'client does not exist'))
    )
}

export type OAuthRedirectSuccessQuery = {
    code: string
    scope: string
    state?: string
}

export function isOAuthRedirectSuccessQuery(obj: unknown): obj is OAuthRedirectSuccessQuery {
    return (
        typeof obj === 'object' && obj !== null
        && 'code' in obj && typeof obj.code === 'string'
        && 'scope' in obj && typeof obj.scope === 'string'
        && 'state' in obj && (typeof obj.state === 'string' || obj.state === undefined)
    )
}

export type OAuthRedirectErrorQuery = {
    error: string
    error_description: string
    state?: string
}

export function isOAuthRedirectErrorQuery(obj: unknown): obj is OAuthRedirectErrorQuery {
    return (
        typeof obj === 'object' && obj !== null
        && 'error' in obj && typeof obj.error === 'string'
        && 'error_description' in obj && typeof obj.error_description === 'string'
        && 'state' in obj && (typeof obj.state === 'string' || obj.state === undefined)
    )
}

//****************************HELPER FUNCTIONS****************************//
function isValidHttpsUrl(url: string | URL): boolean {
    
    if(typeof url === 'object' && url instanceof URL) {
        return url.protocol === 'https:'
    }

    let tryUrl
    try {
        tryUrl = new URL(url)
    } catch (e) {
        return false
    }

    return tryUrl.protocol === 'https:'
}