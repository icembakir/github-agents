import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Activity data is required');
  const data = input as { userId?: unknown; teamId?: unknown; type?: unknown; minutes?: unknown };
  if (typeof data.userId !== 'string' || !mongoose.isValidObjectId(data.userId)
    || typeof data.teamId !== 'string' || !mongoose.isValidObjectId(data.teamId)
    || typeof data.type !== 'string' || data.type.trim() === ''
    || typeof data.minutes !== 'number' || !Number.isFinite(data.minutes) || data.minutes <= 0) {
    throw httpError(400, 'A valid userId, teamId, type, and positive minutes value are required');
  }
  const [user, team] = await Promise.all([
    User.findById(data.userId).lean(),
    Team.findById(data.teamId).lean(),
  ]);
  if (!user) throw httpError(404, 'User not found');
  if (!team) throw httpError(404, 'Team not found');

  return Activity.create({
    user: user._id,
    team: team._id,
    type: data.type.trim(),
    minutes: data.minutes,
    points: data.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Team data is required');
  const data = input as { name?: unknown; mascot?: unknown; members?: unknown };
  if (typeof data.name !== 'string' || data.name.trim() === '') throw httpError(400, 'Team name is required');
  if (typeof data.mascot !== 'string' || data.mascot.trim() === '') throw httpError(400, 'Team mascot is required');

  let members: mongoose.Types.ObjectId[] = [];
  if (data.members !== undefined) {
    if (!Array.isArray(data.members)) throw httpError(400, 'Team members must be an array');
    if (data.members.some((member) => typeof member !== 'string' || !mongoose.isValidObjectId(member))) {
      throw httpError(400, 'Team members must contain valid user IDs');
    }
    members = data.members as mongoose.Types.ObjectId[];
  }
  return Team.create({
    name: data.name.trim(),
    mascot: data.mascot.trim(),
    members,
  });
}

export async function getLeaderboard() {
  const teams = await Team.find().lean();
  const entries = await Promise.all(teams.map(async (team) => {
    const activities = await Activity.find({ team: team._id }).lean();
    const totalPoints = activities.reduce((total, activity) => total + (activity.points ?? 0), 0);
    return { teamName: team.name, totalPoints };
  }));
  return entries
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw httpError(404, 'User not found');

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const activityFocus: Record<string, string> = {
    run: 'endurance',
    walk: 'mobility',
    cycle: 'endurance',
    strength: 'strength',
  };
  const focus = recentActivity?.type ? (activityFocus[recentActivity.type] ?? user.fitnessGoal) : user.fitnessGoal;
  const workout = await Workout.findOne({ focus }).lean();
  if (!workout) return [];

  const reason = recentActivity
    ? `Recommended for ${recentActivity.type} activity and the ${focus} goal.`
    : `Recommended to support the ${focus} fitness goal.`;
  return [{ ...workout, reason }];
}

export { User };
