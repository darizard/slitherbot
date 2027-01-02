export class TokenValidationResponseError extends Error {

    constructor(responseBody: any) {

        let msg: string

        if(typeof responseBody === 'object') msg = JSON.stringify(responseBody)
        else msg = responseBody

        super(`Unexpected response received attempting to ` 
            + `validate Twitch OAuth token. Body: ${msg}`)
            
    }

}

export class TokenRefreshResponseError extends Error {

    constructor(responseBody: any) {

        let msg: string

        if(typeof responseBody === 'object') msg = JSON.stringify(responseBody)
        else msg = responseBody

        super(`Unexpected response received attempting to `
            + `refresh Twitch OAuth token. Body: ${msg}`)

    }

}

