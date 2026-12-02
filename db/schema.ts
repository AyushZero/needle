import { sqliteTable, text, integer, real, index } from 'drizzle-orm/sqlite-core';
export const challenges = sqliteTable('challenges', {
  id: text('id').primaryKey(), songs: text('songs').notNull(), created: integer('created').notNull(),
});
export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(), challenge: text('challenge').notNull().references(() => challenges.id),
  state: text('state').notNull(), revision: integer('revision').notNull().default(0), created: integer('created').notNull(),
});
export const scores = sqliteTable('scores', {
  session: text('session').primaryKey().references(() => sessions.id),
  challenge: text('challenge').notNull().references(() => challenges.id), name: text('name').notNull(),
  points: integer('points').notNull(), correct: integer('correct').notNull(), total: integer('total').notNull(),
  seconds: real('seconds').notNull(), created: integer('created').notNull(),
}, table => [index('scores_challenge_points').on(table.challenge, table.points)]);
