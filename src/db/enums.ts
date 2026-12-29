export type RefreshTokenStatus = 'active' | 'used' | 'revoked'

/**
 * Other options:
 * =============================================================================
 * **Verbose option: good for use with eventual Zod runtime type validation
 * and IDE operations such as Find All References**
 * 
 * export const RefreshTokenStatus = {
 *  ACTIVE: 'active',
 *  USED: 'used',
 *  REVOKED: 'revoked'
 * } as const;
 * 
 * export type RefreshTokenStatus = (typeof RefreshTokenStatus)[keyof typeof RefreshTokenStatus];
 * 
 * =============================================================================
 * **Middle ground: For runtime validation access only**
 * 
 * export const REFRESH_TOKEN_STATUSES = ['active', 'used', 'revoked'] as const;
 * export type RefreshTokenStatus = (typeof REFRESH_TOKEN_STATUSES)[number];
 * 
 * =============================================================================
 */
