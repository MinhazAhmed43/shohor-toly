// Pure helper functions for transport route search (no database access here).
// They are used by services/transportSearchService.js and the transport controller.

export const WEEKDAY_BY_UTC_INDEX = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday'
];

// Bangladesh week order, used when listing operating days
const WEEK_ORDER = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

export function isObjectIdText(value) {
  return typeof value === 'string' && OBJECT_ID_REGEX.test(value);
}

// "  Gulistan,   DHAKA " -> "gulistan dhaka"
// Works with English and Bangla letters (keeps letters, marks and digits).
export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
}

// "2026-12-12" -> { date: '2026-12-12', day: 'saturday' }. Returns null when the date is not real.
export function parseJourneyDate(dateText) {
  if (typeof dateText !== 'string' || !DATE_REGEX.test(dateText)) return null;
  const parsed = new Date(`${dateText}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== dateText) return null;
  return { date: dateText, day: WEEKDAY_BY_UTC_INDEX[parsed.getUTCDay()] };
}

// ---------------------------------------------------
// Place-name matching
// ---------------------------------------------------

export function prepareQuery(text) {
  const norm = normalizeText(text);
  return { text, norm, tokens: norm.split(' ').filter(Boolean) };
}

// 100 = same text, 80 = the words appear together, 50 = every typed word starts a word, 0 = no match
function scoreText(text, query) {
  const target = normalizeText(text);
  if (!target || !query.norm) return 0;
  if (target === query.norm) return 100;
  if (` ${target} `.includes(` ${query.norm} `)) return 80;

  const words = target.split(' ');
  const everyWordMatches = query.tokens.every((token) => words.some((word) => word.startsWith(token)));
  return everyWordMatches ? 50 : 0;
}

// A stop's name counts fully. Its area counts a little less.
export function scoreEntry(entry, query) {
  const nameScore = scoreText(entry.name, query);
  const areaScore = entry.area ? Math.floor(scoreText(entry.area, query) * 0.6) : 0;
  return Math.max(nameScore, areaScore);
}

// ---------------------------------------------------
// Route sequence: start -> stops in order -> end
// ---------------------------------------------------

// Every entry: { key, kind: 'start' | 'stop' | 'end', stopId, name, area, address, location, position }
// A stop with the same name as the route's start (first stop) or end (last stop) is merged into
// that start/end entry, so fares and map points of those stops can still be found.
export function buildSequence(route, stops) {
  const startName = normalizeText(route.departureLocation);
  const endName = normalizeText(route.arrivalLocation);
  const sortedStops = [...stops].sort((a, b) => a.order - b.order);

  const entries = sortedStops.map((stop) => ({
    key: String(stop._id),
    kind: 'stop',
    stopId: String(stop._id),
    name: stop.name,
    area: stop.area || '',
    address: stop.address || '',
    location: {
      latitude: stop.location?.latitude ?? null,
      longitude: stop.location?.longitude ?? null
    }
  }));

  if (entries.length > 0 && normalizeText(entries[0].name) === startName) {
    entries[0].kind = 'start';
  } else {
    entries.unshift({
      key: 'start',
      kind: 'start',
      stopId: null,
      name: route.departureLocation,
      area: '',
      address: '',
      location: { latitude: null, longitude: null }
    });
  }

  const last = entries[entries.length - 1];
  if (entries.length > 1 && last.kind === 'stop' && normalizeText(last.name) === endName) {
    last.kind = 'end';
  } else {
    entries.push({
      key: 'end',
      kind: 'end',
      stopId: null,
      name: route.arrivalLocation,
      area: '',
      address: '',
      location: { latitude: null, longitude: null }
    });
  }

  return entries.map((entry, index) => ({ ...entry, position: index + 1 }));
}

// The best "from -> to" pair on one route. The destination must come AFTER the boarding stop.
// Returns null when the route does not travel from "from" to "to" in that order.
export function findBestSegment(sequence, fromQuery, toQuery) {
  const fromScores = sequence.map((entry) => scoreEntry(entry, fromQuery));
  const toScores = sequence.map((entry) => scoreEntry(entry, toQuery));

  let best = null;
  for (let i = 0; i < sequence.length; i += 1) {
    if (fromScores[i] === 0) continue;
    for (let j = i + 1; j < sequence.length; j += 1) {
      if (toScores[j] === 0) continue;
      const score = fromScores[i] + toScores[j];
      const gap = j - i;
      if (!best || score > best.score || (score === best.score && gap < best.gap)) {
        best = { fromIndex: i, toIndex: j, score, gap };
      }
    }
  }
  return best;
}

// Finds an entry from a selection value: a stop id, or the words "start" / "end"
export function findEntryIndex(sequence, selection) {
  const byKey = sequence.findIndex((entry) => entry.key === selection);
  if (byKey !== -1) return byKey;
  if (selection === 'start') return sequence.findIndex((entry) => entry.kind === 'start');
  if (selection === 'end') return sequence.findIndex((entry) => entry.kind === 'end');
  return -1;
}

// Checks a boarding/destination selection. Returns { fromIndex, toIndex } or { error }.
export function resolveSelection(sequence, fromSelection, toSelection) {
  const fromIndex = findEntryIndex(sequence, fromSelection);
  const toIndex = findEntryIndex(sequence, toSelection);

  if (fromIndex === -1 || toIndex === -1) {
    return { error: 'The selected stops are not part of this route.' };
  }
  if (toIndex <= fromIndex) {
    return { error: 'The destination stop must come after the boarding stop on this route.' };
  }
  return { fromIndex, toIndex };
}

// ---------------------------------------------------
// Schedules and fares
// ---------------------------------------------------

const isoDay = (value) => (value ? new Date(value).toISOString().slice(0, 10) : null);

// Does this schedule run on the journey date? (journey = result of parseJourneyDate, or null)
export function scheduleRunsOn(schedule, journey) {
  if (!journey) return true;
  if (!schedule.operatingDays.includes(journey.day)) return false;

  const startsOn = isoDay(schedule.effectiveFrom);
  const endsOn = isoDay(schedule.effectiveUntil);
  if (startsOn && journey.date < startsOn) return false;
  if (endsOn && journey.date > endsOn) return false;
  return true;
}

export function publicRoute(route) {
  return {
    _id: route._id,
    name: route.name,
    transportType: route.transportType,
    operator: route.operator,
    departureLocation: route.departureLocation,
    arrivalLocation: route.arrivalLocation,
    estimatedDurationMinutes: route.estimatedDurationMinutes,
    routeDescription: route.routeDescription,
    image: route.image,
    dataStatus: route.dataStatus,
    lastVerifiedAt: route.lastVerifiedAt
  };
}

export function publicSchedule(schedule, journey = null) {
  const result = {
    _id: schedule._id,
    departureLocation: schedule.departureLocation,
    destination: schedule.destination,
    departureTime: schedule.departureTime,
    arrivalTime: schedule.arrivalTime,
    operatingDays: schedule.operatingDays,
    effectiveFrom: schedule.effectiveFrom,
    effectiveUntil: schedule.effectiveUntil,
    status: schedule.status,
    notes: schedule.notes,
    dataStatus: schedule.dataStatus,
    lastVerifiedAt: schedule.lastVerifiedAt
  };
  if (journey) {
    result.runsOnDate = schedule.status !== 'suspended' && scheduleRunsOn(schedule, journey);
  }
  return result;
}

export function publicFare(fare) {
  return {
    _id: fare._id,
    fare: fare.fare,
    currency: fare.currency,
    passengerCategory: fare.passengerCategory,
    notes: fare.notes,
    dataStatus: fare.dataStatus,
    lastVerifiedAt: fare.lastVerifiedAt
  };
}

const idOf = (value) => String(value?._id ?? value);

function publicEntry(entry) {
  return {
    key: entry.key,
    kind: entry.kind,
    stopId: entry.stopId,
    name: entry.name,
    area: entry.area,
    position: entry.position
  };
}

// Builds everything the page needs for ONE route between a boarding and destination entry:
// the chosen stops, stops in between, schedules that apply, and the real fare records.
//   schedules = all non-suspended schedule records of the route
//   fares     = fare records of the route (stop ids may be ids or populated stops)
export function composeLeg({ route, sequence, fromIndex, toIndex, schedules, fares, journey }) {
  const from = sequence[fromIndex];
  const to = sequence[toIndex];
  const between = sequence.slice(fromIndex + 1, toIndex);

  const applicable = schedules.filter((schedule) => scheduleRunsOn(schedule, journey));

  const runsOnDays = WEEK_ORDER.filter((day) =>
    schedules.some((schedule) => schedule.operatingDays.includes(day))
  );

  const pairFares =
    from.stopId && to.stopId
      ? fares.filter((fare) => idOf(fare.fromStop) === from.stopId && idOf(fare.toStop) === to.stopId)
      : [];

  return {
    route: publicRoute(route),
    segment: {
      from: publicEntry(from),
      to: publicEntry(to),
      boardingIsRouteStart: from.kind === 'start',
      alightingIsRouteEnd: to.kind === 'end',
      isFullRoute: from.kind === 'start' && to.kind === 'end',
      intermediateStops: between.map(publicEntry),
      intermediateCount: between.length
    },
    schedules: applicable.map((schedule) => publicSchedule(schedule)),
    scheduleSummary: {
      totalScheduled: schedules.length,
      availableOnDate: journey ? applicable.length : null,
      runsOnDays,
      dateChecked: journey ? journey.date : null,
      dayChecked: journey ? journey.day : null
    },
    fares: pairFares.map(publicFare).sort((a, b) => a.fare - b.fare),
    fareAvailable: pairFares.length > 0
  };
}