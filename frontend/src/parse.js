const SORTS = [[/strongest|stronger/, "strength"], [/fastest|faster/, "speed"], [/smartest|smarter/, "intelligence"], [/most powerful|more powerful/, "power"]];

export function parseQuery(text, teams, all) {
  let q = text.toLowerCase().trim();
  const params = {}, out = { params, said: [] };
  const than = q.match(/(stronger|faster|smarter|more powerful) than (.+)/);
  if (than) {
    const who = [...all].sort((a, b) => b.name.length - a.name.length).find((c) => than[2].startsWith(c.name.toLowerCase()));
    if (!who) return null;
    out.than = who;
    q = q.replace(who.name.toLowerCase(), "");
  }
  const sort = SORTS.find(([re]) => re.test(q));
  if (sort) { params.sort_by = sort[1]; out.said.push(than ? `${sort[1]} above ${out.than.name}` : `sort by ${sort[1]}`); }
  if (/\bvillains?\b/.test(q)) params.alignment = "bad";
  else if (/\bhero(es)?\b/.test(q)) params.alignment = "good";
  else if (/\bneutrals?\b/.test(q)) params.alignment = "neutral";
  if (params.alignment) out.said.push(`alignment ${params.alignment}`);
  const era = q.match(/\b(before|after|since) ((19|20)\d\d)/);
  if (era) { out.era = [era[1], +era[2]]; out.said.push(`debut ${era[1]} ${era[2]}`); }
  const team = [...teams].sort((a, b) => b.name.length - a.name.length)
    .find((t) => (q + " ").match(new RegExp(`\\b(in|on|from) (the )?${t.name.toLowerCase().replace(/[^a-z0-9 -]/g, ".")}\\W`)));
  if (team) { params.team = team.name; out.said.push(`team ${team.name}`); }
  return out.said.length ? out : null;
}
