import { Request } from 'express'

export type SlitherAuthenticatedRequest = Request & {
    twitchId?: string
    fileValidationError?: string
}

export type SlitherTokenType = 'access' | 'refresh' | 'alerts'

export type AlertsWSAuthInfo = {

    userId: string,
    alertsJwt: string

}

export * as default from './authtypes.js'