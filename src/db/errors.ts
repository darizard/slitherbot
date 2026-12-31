interface MySqlDriverError extends Error {

    code: string
    errno: number
    sqlState?: string

}

export function isMySqlDriverError(error: unknown): error is MySqlDriverError {
    return (
        error instanceof Error
        && 'code' in error && typeof error.code === 'string'
        && 'errno' in error && typeof error.errno === 'number'
        && (!('sqlState' in error) || ('sqlState' in error && typeof error.sqlState === 'string'))
    )
}

export class DuplicateEntryError extends Error {
    
    constructor(message = 'Resource already exists') {
        super(message)
        this.name = 'DuplicateEntryError'
    }

}