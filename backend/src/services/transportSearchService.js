import { TransportRoute, TransportStop, TransportSchedule, TransportFare } from '../models/index.js';
import {
  buildSequence,
  composeLeg,
  findBestSegment,
  prepareQuery
} from '../utils/transportSearchHelpers.js';

export const SEARCH_RESULT_LIMIT = 50;

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// A loose database filter: the longest typed word, anywhere in the text.
// It only narrows the list of routes. The exact matching is done afterwards in JavaScript.
function looseFilter(query) {
  const longestWord = [...query.tokens].sort((a, b) => b.length - a.length)[0] || query.norm;
  return new RegExp(escapeRegex(longestWord), 'i');
}

// ---------------------------------------------------
// Direct routes: one vehicle goes from "from" to "to" (stops must be in the right order)
// ---------------------------------------------------
export async function searchDirectRoutes({ from, to, transportType = null, journey = null }) {
  const fromQuery = prepareQuery(from);
  const toQuery = prepareQuery(to);
  const fromHint = looseFilter(fromQuery);
  const toHint = looseFilter(toQuery);

  const routeFilter = { isActive: true };
  if (transportType) routeFilter.transportType = transportType;

  // 1) Routes that could contain both places (stops or route start/end)
  const [fromStopRoutes, toStopRoutes] = await Promise.all([
    TransportStop.distinct('route', { $or: [{ name: fromHint }, { area: fromHint }] }),
    TransportStop.distinct('route', { $or: [{ name: toHint }, { area: toHint }] })
  ]);

  const candidates = await TransportRoute.find({
    ...routeFilter,
    $and: [
      { $or: [{ departureLocation: fromHint }, { _id: { $in: fromStopRoutes } }] },
      { $or: [{ arrivalLocation: toHint }, { _id: { $in: toStopRoutes } }] }
    ]
  }).lean();

  if (candidates.length === 0) return [];

  // 2) Stops of those routes (one query), then check the order on every route
  const stops = await TransportStop.find({ route: { $in: candidates.map((route) => route._id) } })
    .sort({ route: 1, order: 1 })
    .lean();

  const stopsByRoute = new Map();
  for (const stop of stops) {
    const key = String(stop.route);
    if (!stopsByRoute.has(key)) stopsByRoute.set(key, []);
    stopsByRoute.get(key).push(stop);
  }

  const matches = [];
  for (const route of candidates) {
    const sequence = buildSequence(route, stopsByRoute.get(String(route._id)) || []);
    const best = findBestSegment(sequence, fromQuery, toQuery);
    if (best) matches.push({ route, sequence, best });
  }

  if (matches.length === 0) return [];

  // 3) Real schedule and fare records of the matched routes (one query each)
  const matchedIds = matches.map((match) => match.route._id);

  const scheduleDocs = await TransportSchedule.find({
    route: { $in: matchedIds },
    status: { $ne: 'suspended' }
  })
    .sort({ departureTime: 1 })
    .lean();

  const fareClauses = matches
    .map((match) => ({
      from: match.sequence[match.best.fromIndex].stopId,
      to: match.sequence[match.best.toIndex].stopId,
      route: match.route._id
    }))
    .filter((pair) => pair.from && pair.to)
    .map((pair) => ({ route: pair.route, fromStop: pair.from, toStop: pair.to }));

  const fareDocs = fareClauses.length
    ? await TransportFare.find({ $or: fareClauses }).lean()
    : [];

  const group = (items) => {
    const map = new Map();
    for (const item of items) {
      const key = String(item.route);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    }
    return map;
  };
  const schedulesByRoute = group(scheduleDocs);
  const faresByRoute = group(fareDocs);

  // 4) Build the answer. Best matches first, then the ones with fewer stops in between.
  return matches
    .sort(
      (a, b) =>
        b.best.score - a.best.score ||
        a.best.gap - b.best.gap ||
        a.route.name.localeCompare(b.route.name)
    )
    .slice(0, SEARCH_RESULT_LIMIT)
    .map((match) => ({
      optionId: String(match.route._id),
      type: 'direct',
      legs: [
        composeLeg({
          route: match.route,
          sequence: match.sequence,
          fromIndex: match.best.fromIndex,
          toIndex: match.best.toIndex,
          schedules: schedulesByRoute.get(String(match.route._id)) || [],
          fares: faresByRoute.get(String(match.route._id)) || [],
          journey
        })
      ]
    }));
}

// ---------------------------------------------------
// Main entry point of route search.
// Every result is an "option" made of "legs". A direct route is an option with ONE leg.
// Connecting routes (change vehicle at a shared stop) can be added later by appending
// options with two or more legs here. The API and the page already read the "legs" list.
// ---------------------------------------------------
export async function searchRoutes(params) {
  return searchDirectRoutes(params);
}