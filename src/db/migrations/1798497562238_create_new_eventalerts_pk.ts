import { type Kysely, sql } from 'kysely'

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function up(db: Kysely<any>): Promise<void> {

	// Use raw sql so that the table is only rebuilt once
	await sql`
		ALTER TABLE EventAlerts
			DROP CONSTRAINT fk_alerts_eventsub,
			DROP PRIMARY KEY,
			ADD COLUMN alert_id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY FIRST,
			ADD CONSTRAINT fk_EventAlerts_EventSub FOREIGN KEY (sub_id) REFERENCES EventSubs(sub_id) ON DELETE CASCADE ON UPDATE CASCADE
	`.execute(db)

}

// `any` is required here since migrations should be frozen in time. alternatively, keep a "snapshot" db interface.
export async function down(db: Kysely<any>): Promise<void> {
	
	await sql`
		ALTER TABLE EventAlerts
			DROP CONSTRAINT fk_EventAlerts_EventSub,
			DROP COLUMN alert_id,
			ADD CONSTRAINT fk_alerts_eventsub FOREIGN KEY (sub_id) REFERENCES EventSubs(sub_id) ON DELETE CASCADE ON UPDATE CASCADE,
			ADD PRIMARY KEY (sub_id)
	`.execute(db)

}
