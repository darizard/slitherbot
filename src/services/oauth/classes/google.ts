
import crypto from 'crypto'
import { googleConfig, hostConfig } from "../../../config.js"
import { OAuth2Client } from 'google-auth-library'

export class GoogleOAuth {

    static readonly #AUTH_STATES = new Set<string>()

    static readonly #scopes = new Set<string>(['https://www.googleapis.com/auth/userinfo.email', 
                                               'https://www.googleapis.com/auth/userinfo.profile', 
                                               'openid'])

    static #getScopes(): string {

        let scopes = ''
        for(let scope of this.#scopes) scopes += `${scope} `
        return scopes.substring(0, scopes.length-1)
        
    }

    static getAuthUrl(): string {

        const state = crypto.randomBytes(32).toString('hex')
        this.#AUTH_STATES.add(state)
    
        setTimeout(() => { this.#AUTH_STATES.delete(state) }, 1000 * 60 * 10) // State is valid for 10 minutes. After that, remove it from the array so it cannot be used to authenticate.

        const scopes = this.#getScopes()

        const client = new OAuth2Client({
            clientId: googleConfig.clientId,
            clientSecret: googleConfig.clientSecret,
            redirectUri: `https://${hostConfig.hostName}/slither/auth/google/oauth/redir`
        })

        return client.generateAuthUrl({
            scope: scopes
        })

    }

}

