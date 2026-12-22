import crypto from 'crypto'
import { hostConfig, twitchConfig } from '../../../config.js'

export class TwitchOAuth {

    static readonly #AUTH_REDIRECT_URI = new URL(`https://${hostConfig.hostName}/slither/auth/twitch/oauth/redir`)
    static readonly #AUTH_STATES = new Set<string>()

    static getAuthUrl(): string {

        const state = crypto.randomBytes(32).toString('hex')
	    this.#AUTH_STATES.add(state)
	
	    setTimeout(() => { this.#AUTH_STATES.delete(state) }, 1000 * 60 * 10) // State is valid for 10 minutes. After that, remove it from the array so it cannot be used to authenticate.

        return `https://id.twitch.tv/oauth2/authorize`
				+ `?client_id=${twitchConfig.clientId}` 
				+ `&redirect_uri=${this.#AUTH_REDIRECT_URI}`
				+ `&response_type=code`
				+ `&scope=${this.#getURIEncodedScopes()}`
				+ `&state=${state}`

    }

    static getAuthRedirectUri(): string {

        return this.#AUTH_REDIRECT_URI.toString()

    }

    static verifyState(state: string): boolean {

        return(this.#AUTH_STATES.delete(state))

    }

    static #getURIEncodedScopes(): string {

        let scopes = ''
        for(let scope of this.#scopes) scopes += `${encodeURIComponent(scope)}+`
        return scopes.substring(0, scopes.length-1)
        
    }
    
    static readonly #scopes = new Set<string>(['bits:read', 'channel:read:redemptions', 'channel:manage:redemptions', 
	    'moderator:read:followers', 'channel:read:subscriptions', 'moderator:read:shoutouts', 'moderator:manage:shoutouts', 
	    'channel:read:hype_train', 'channel:read:predictions', 'channel:manage:predictions', 'channel:read:polls',
	    'channel:manage:polls', 'user:read:chat', 'moderator:manage:shoutouts'])
}

