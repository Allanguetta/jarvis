import pg from 'pg';
import { v4 as uuid } from 'uuid';
import { XP_REWARDS, xpForLevel, levelForXp } from '@jarvis/shared';

export async function getOrCreateProfile(pool: pg.Pool, userId: string) {
  let result = await pool.query('SELECT * FROM user_profiles WHERE user_id = $1', [userId]);
  if (result.rows.length === 0) {
    const id = uuid();
    result = await pool.query(
      `INSERT INTO user_profiles (id, user_id) VALUES ($1, $2) RETURNING *`,
      [id, userId]
    );
  }
  return result.rows[0];
}

export async function awardXP(
  pool: pg.Pool,
  userId: string,
  amount: number,
  reason: string,
  sourceType: string = 'study',
  sourceId?: string,
): Promise<{ newXP: number; newLevel: number; leveledUp: boolean }> {
  // Record in ledger
  await pool.query(
    `INSERT INTO xp_ledger (id, user_id, amount, reason, source_type, source_id)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [uuid(), userId, amount, reason, sourceType, sourceId || null]
  );

  // Update profile
  const profile = await getOrCreateProfile(pool, userId);
  const oldLevel = profile.level;
  const newXP = profile.xp + amount;
  const newLevel = levelForXp(newXP);

  await pool.query(
    'UPDATE user_profiles SET xp = $1, level = $2, updated_at = NOW() WHERE user_id = $3',
    [newXP, newLevel, userId]
  );

  return { newXP, newLevel, leveledUp: newLevel > oldLevel };
}

export async function updateStreak(pool: pg.Pool, userId: string): Promise<{ streakDays: number; isNew: boolean }> {
  const profile = await getOrCreateProfile(pool, userId);
  const today = new Date().toISOString().split('T')[0];
  const lastStudy = profile.last_study_date;

  let streakDays = profile.streak_days;
  let isNew = false;

  if (lastStudy === today) {
    // Already studied today
    return { streakDays, isNew: false };
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  if (lastStudy === yesterdayStr) {
    // Continuing streak
    streakDays += 1;
  } else {
    // Streak broken or first day
    streakDays = 1;
    isNew = true;
  }

  const longestStreak = Math.max(profile.longest_streak, streakDays);

  await pool.query(
    `UPDATE user_profiles SET streak_days = $1, longest_streak = $2, last_study_date = $3, updated_at = NOW()
     WHERE user_id = $4`,
    [streakDays, longestStreak, today, userId]
  );

  // Award streak bonus XP
  const bonus = Math.min(streakDays * XP_REWARDS.STREAK_BONUS_PER_DAY, XP_REWARDS.STREAK_BONUS_CAP);
  if (bonus > 0 && isNew) {
    await awardXP(pool, userId, bonus, `Streak bonus (day ${streakDays})`, 'streak');
  }

  return { streakDays, isNew };
}

export async function checkDailyGoal(pool: pg.Pool, userId: string): Promise<{ met: boolean; minutes: number; goal: number }> {
  const profile = await getOrCreateProfile(pool, userId);
  const today = new Date().toISOString().split('T')[0];

  const result = await pool.query(
    `SELECT COALESCE(SUM(duration_seconds), 0) as total_seconds
     FROM study_sessions WHERE user_id = $1 AND started_at::date = $2::date`,
    [userId, today]
  );

  const minutes = Math.floor(parseInt(result.rows[0].total_seconds) / 60);
  const met = minutes >= profile.daily_goal_minutes;

  return { met, minutes, goal: profile.daily_goal_minutes };
}
