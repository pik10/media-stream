import db from '../config/database.js';

function parseBoolean(value, fallback = true) {
  if (value === null || value === undefined) return fallback;
  const normalized = String(value).toLowerCase().trim();
  return normalized === 'true' || normalized === '1' || normalized === 'yes';
}

export const settingsService = {
  getAllowRegistrations() {
    const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get('allow_registrations');
    // Closed by default: an admin must explicitly open public sign-up.
    return parseBoolean(row?.value, false);
  },

  /**
   * Whether self-registration is currently possible.
   * Always open while the database has no users, so the first admin can be created.
   */
  isRegistrationOpen() {
    const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get();
    return count === 0 || this.getAllowRegistrations();
  },

  setAllowRegistrations(enabled) {
    db.prepare(`
      INSERT INTO app_settings (key, value, updated_at)
      VALUES ('allow_registrations', ?, CURRENT_TIMESTAMP)
      ON CONFLICT(key) DO UPDATE SET
        value = excluded.value,
        updated_at = CURRENT_TIMESTAMP
    `).run(enabled ? 'true' : 'false');
  },

  getAdminSettings() {
    return {
      allowRegistrations: this.getAllowRegistrations()
    };
  }
};
