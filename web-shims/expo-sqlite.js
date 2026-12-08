// Web shim for expo-sqlite (db.ts disables SQLite on Platform.OS === 'web')
module.exports = {
  openDatabaseSync: () => null,
  openDatabaseAsync: async () => null,
};
