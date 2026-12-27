// LeetCode: submissions for every active day, solved counts and topics, and the last accepted problems.

import type { Fetched, Item } from '../../src/features/activity/model/types.ts';
import { dayOf, getJson, noUser } from './get.ts';

const SITE = 'LeetCode';
type Topic = { tagName: string; problemsSolved: number };
interface Profile {
  matchedUser: null | {
    userCalendar: { activeYears: number[] };
    submitStatsGlobal: { acSubmissionNum: { difficulty: string; count: number }[] };
    tagProblemCounts: Record<'advanced' | 'intermediate' | 'fundamental', Topic[]>;
  };
  recentAcSubmissionList: { title: string; titleSlug: string; timestamp: string }[] | null;
}
type Question = { difficulty: string; topicTags: { name: string }[] } | null;

const ask = async <T>(query: string, variables: Record<string, string> = {}) =>
  (await getJson<{ data?: T }>('https://leetcode.com/graphql', SITE, { method: 'POST', headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com' }, body: JSON.stringify({ query, variables }) })).data;

const PROFILE = `query($u:String!){matchedUser(username:$u){userCalendar{activeYears}submitStatsGlobal{acSubmissionNum{difficulty count}}tagProblemCounts{advanced{tagName problemsSolved}intermediate{tagName problemsSolved}fundamental{tagName problemsSolved}}}recentAcSubmissionList(username:$u,limit:20){title titleSlug timestamp}}`;

export async function leetcode(user: string, since?: number): Promise<Fetched> {
  const p = await ask<Profile>(PROFILE, { u: user });
  const me = p?.matchedUser;
  if (!me) throw noUser(SITE, user);

  const years = me.userCalendar.activeYears.filter((y) => Number.isInteger(y) && (!since || y >= since));
  const calendars = years.length ? await ask<Record<string, { userCalendar: { submissionCalendar: string } }>>(`query($u:String!){${years.map((y) => `y${y}:matchedUser(username:$u){userCalendar(year:${y}){submissionCalendar}}`).join('')}}`, { u: user }) : {};
  const days: Record<string, number> = {};
  for (const c of Object.values(calendars ?? {})) for (const [at, n] of Object.entries(JSON.parse(c.userCalendar.submissionCalendar) as Record<string, number>)) days[dayOf(Number(at))] = n;

  const recent = (p.recentAcSubmissionList ?? []).filter((r) => /^[a-z0-9-]+$/.test(r.titleSlug));
  const about = recent.length ? await ask<Record<string, Question>>(`{${recent.map((r, i) => `q${i}:question(titleSlug:"${r.titleSlug}"){difficulty topicTags{name}}`).join('')}}`).catch(() => undefined) : undefined;
  const items = recent.map((r, i): Item => {
    const on = dayOf(Number(r.timestamp));
    const q = about?.[`q${i}`];
    return { id: `leetcode:${r.titleSlug}:${on}`, site: 'leetcode', on, kind: 'problem', title: r.title, url: `https://leetcode.com/problems/${r.titleSlug}/`, level: q?.difficulty, tags: q?.topicTags.map((t) => t.name) };
  });

  const solved = (d: string) => me.submitStatsGlobal.acSubmissionNum.find((a) => a.difficulty === d)?.count ?? 0;
  const topics = Object.values(me.tagProblemCounts).flat().map((t) => ({ name: t.tagName, count: t.problemsSolved })).sort((a, b) => b.count - a.count);
  return { days, items, stats: { solved: { total: solved('All'), easy: solved('Easy'), medium: solved('Medium'), hard: solved('Hard') }, topics } };
}
