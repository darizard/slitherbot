import type { Kysely } from 'kysely'

/*
 * a. AppOAuth
 *	- twitch_app_token: App Access Token from Twitch's EventSub system
 *	- twitch_token_expires_at: App Access Token's expiration timestamp,
 *		in seconds
 * b. Users
 *	- user_id: User ID in the scope of the Slither Twitch Helper app
 *	- display_name: User's display name at Slither scope
 *	- google_id: If the user authenticated with Google, their unique ID
 *	- email: User's email
 *	- email_verified: Whether the email has been verified
 *	- login: The user's login name. Usually automatically generated
 * c. Channels
 *	- channel_id: Twitch channel ID, received on successful OAuth
 *	- user_id: User ID in the Slither scope FK to Users table.
 *	- twitch_access_token: User Access Token from Twitch
 *	- twitch_refresh_token: Refresh Token used to obtain new Access Tokens
 *	- twitch_access_token_expires_at: UAT expiration timestamp, in seconds
 */
export async function up(db: Kysely<any>): Promise<void> {

	await db.schema.createTable('AppOAuth').ifNotExists()
		.addColumn('twitch_app_token', 'varchar(50)', (col) => col.primaryKey())
		.addColumn('twitch_token_expires_at', 'integer', (col) => col.unsigned())
		.execute()

}

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function down(db: Kysely<any>): Promise<void> {
	
	await db.schema.dropTable('AppOAuth').ifExists().execute()

}
