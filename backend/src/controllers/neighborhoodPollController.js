import { CommunityPoll, PollVote } from '../models/CommunityEngagementModels.js';
import { handle, fail, paginate } from './neighborhoodController.js';
import { readable, isOwner } from '../middleware/communityAccess.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';
import { notifyMembers } from '../utils/communityNotify.js';

const AUTHOR = { path: 'author', select: 'name profileImage' };
const DISCLAIMER = 'This is an informal community poll, not an official or legally binding election.';

const stateOf = (poll, now = Date.now()) => {
  if (poll.closedAt || new Date(poll.endsAt).getTime() <= now) return 'closed';
  return new Date(poll.startsAt).getTime() > now ? 'scheduled' : 'open';
};

// Only totals leave the server; who voted for what is never returned
async function present(req, polls) {
  const ids = polls.map((p) => p._id);
  const [counts, mine] = await Promise.all([
    PollVote.aggregate([
      { $match: { poll: { $in: ids } } },
      { $group: { _id: { poll: '$poll', option: '$option' }, votes: { $sum: 1 } } }
    ]),
    req.user ? PollVote.find({ poll: { $in: ids }, user: req.user._id }).lean() : []
  ]);
  const totals = new Map(counts.map((c) => [`${c._id.poll}:${c._id.option}`, c.votes]));
  const choice = new Map(mine.map((v) => [String(v.poll), String(v.option)]));
  return polls.map((p) => {
    const options = p.options.map((o) => ({ ...o, votes: totals.get(`${p._id}:${o._id}`) || 0 }));
    const myVote = choice.get(String(p._id)) || null;
    const state = stateOf(p);
    return {
      ...p,
      options,
      totalVotes: options.reduce((sum, o) => sum + o.votes, 0),
      state,
      myVote,
      canVote: req.access.isMember && state === 'open' && !myVote,
      canClose: req.access.isAdmin && state !== 'closed',
      canDelete: isOwner(req, p) || req.access.isAdmin
    };
  });
}

const findPoll = (req) =>
  isValidObjectId(req.params.pollId)
    ? CommunityPoll.findOne({ ...readable(req), _id: req.params.pollId })
    : null;

export const listPolls = handle(async (req, res) => {
  const result = await paginate(CommunityPoll, readable(req), req.query, { populate: AUTHOR });
  result.data = await present(req, result.data);
  res.json({ ...result, access: req.access, disclaimer: DISCLAIMER });
});

export const getPoll = handle(async (req, res) => {
  const poll = await findPoll(req)?.populate(AUTHOR).lean();
  if (!poll) return fail(res, 404, 'Poll not found.');
  const [data] = await present(req, [poll]);
  res.json({ success: true, data, disclaimer: DISCLAIMER });
});

export const createPoll = handle(async (req, res) => {
  const { question, options, startsAt, endsAt, visibility } = req.body;
  const poll = await CommunityPoll.create({
    question, endsAt, visibility,
    startsAt: startsAt || new Date(),
    options: options.map((text) => ({ text })),
    neighborhood: req.neighborhood._id,
    author: req.user._id
  });
  await notifyMembers(req.neighborhood, req.user._id, 'neighborhood_poll', 'New community poll');
  res.status(201).json({ success: true, data: poll });
});

export const vote = handle(async (req, res) => {
  const poll = await findPoll(req);
  if (!poll) return fail(res, 404, 'Poll not found.');
  if (stateOf(poll) !== 'open') return fail(res, 409, 'Voting is not open for this poll.');
  if (!poll.options.id(req.body.optionId)) return fail(res, 400, 'Invalid option.');
  try {
    await PollVote.create({ poll: poll._id, user: req.user._id, option: req.body.optionId });
  } catch (err) {
    if (err.code === 11000) return fail(res, 409, 'You have already voted. Votes cannot be changed.');
    throw err;
  }
  const [data] = await present(req, [poll.toObject()]);
  res.status(201).json({ success: true, data });
});

export const closePoll = handle(async (req, res) => {
  if (!req.access.isAdmin) return fail(res, 403, 'Only neighborhood admins can close polls.');
  const poll = await findPoll(req);
  if (!poll) return fail(res, 404, 'Poll not found.');
  poll.closedAt ||= new Date();
  await poll.save();
  res.json({ success: true, data: poll });
});

export const deletePoll = handle(async (req, res) => {
  const poll = await findPoll(req);
  const own = poll && isOwner(req, poll);
  if (!poll || (!own && !req.access.isAdmin)) return fail(res, 404, 'Poll not found.');
  poll.set({ moderationState: own ? 'deleted' : 'hidden', moderatedBy: own ? null : req.user._id });
  await poll.save();
  res.json({ success: true, message: 'Poll removed.' });
});