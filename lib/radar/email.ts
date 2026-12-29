// The weekly email, made from the same edition as the page (docs/scam-radar.md). It isn't sent anywhere yet: that needs
// our own domain (plan step 7.2) and people who have ticked the box to get it.
// Every link goes to our own site and nowhere else, there are no images and nothing counts who opened it. The email also
// says you never have to press a link, because that's what we teach.
import { BRAND } from "../brand";
import { peek } from "./peek";
import { covers, dayText, nextWeek, scams, sourceText, WAYS, type Edition, type Fact, type Short, type Story } from "./edition";

export type EmailOptions = {
  /** Our address, like https://hookline.example. No slash at the end. */
  site: string;
  /** This person's own link to stop these emails. */
  stop: string;
  /** They have a plan, or are in a family that does. */
  all: boolean;
};
export type Email = { subject: string; html: string; text: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const lower = (s: string) => (/^(?:[A-Z][a-z]+ |A )/.test(s) && !/^(?:WhatsApp|January|February|March|April|May|June|July|August|September|October|November|December) /.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const sourcesOf = (s: Story, f: Fact) => f.from.map((id) => sourceText(s.sources.find((x) => x.id === id)!)).join(" and ");

const PROMISE = `We'll never ask for your password, your card or a payment in an email.`;
const WHY = "You get this every Monday because you asked for it.";

export function radarEmail(e: Edition, o: EmailOptions): Email {
  for (const u of [o.site, o.stop]) if (!/^https:\/\/[^\s"'<>]+$/.test(u)) throw new Error("radarEmail needs https addresses");
  if (!o.stop.startsWith(`${o.site}/`)) throw new Error("The stop link has to be on our own site");
  const subject = `Scam Radar: ${lower(e.stories[0].title)}`;
  return { subject, html: html(e, o, subject), text: text(e, o) };
}

const page = (e: Edition, o: EmailOptions, at = "") => `${o.site}/radar/${e.week}${at && `#${at}`}`;
const typeIt = (o: EmailOptions) => `Rather not press a link? Good habit. Type ${new URL(o.site).host} yourself and choose Scam Radar.`;

/** Said to people with a plan, who have just read all of it. */
const upToDate = (e: Edition) => `That's all ${scams(e)} on this week's Radar: ${covers(e)}. The next one is due on Monday ${dayText(nextWeek(e.week))}.`;

// ---------- Plain text ----------

function text(e: Edition, o: EmailOptions): string {
  const stories = e.stories.map((s, i) =>
    o.all || i === 0
      ? [
          `${i + 1}. ${s.title.toUpperCase()}`,
          WAYS[s.by].label,
          `The trick: ${s.trick}`,
          "",
          ...(i === 0 ? s.facts : s.facts.slice(0, 2)).flatMap((f) => [f.text, `(Source: ${sourcesOf(s, f)})`, ""]),
          "What to do:",
          ...s.todo.map((t) => `- ${t}`),
          "",
          `How to spot it: ${page(e, o, s.id)}`,
        ].join("\n")
      : `${i + 1}. ${s.title.toUpperCase()}\n${WAYS[s.by].label}\n\n${peek(s).opening}\n(Source: ${peek(s).sources.map(sourceText).join(" and ")})\n\nWith a plan you also get:\n${peek(s).inside.map((t) => `- ${t}`).join("\n")}\n\nSee the plans: ${o.site}/radar#plans`,
  );
  const shorts = (title: string, list: (Short & { when?: string })[]) => (list.length ? [`${title.toUpperCase()}\n\n${list.map((s) => `${s.when ? `${s.when}: ` : ""}${s.title}\n${s.text}\n(Source: ${sourceText(s.source)})`).join("\n\n")}`] : []);
  return [
    `SCAM RADAR\nWeek of ${dayText(e.week, true)}`,
    ...stories,
    ...(o.all ? [...shorts("Still going round", e.also), ...shorts("Coming up", e.ahead), ...(e.word ? [`A WORD FROM JAMAL\n\n${e.word}`] : [])] : []),
    ...(o.all ? [`YOU'RE UP TO DATE\n\n${upToDate(e)}`] : []),
    `SEND THIS TO YOUR FAMILY\n\n${e.share}`,
    `${PROMISE} ${typeIt(o)}`,
    `${WHY}\nStop these emails: ${o.stop}`,
    BRAND,
  ].join("\n\n----------\n\n");
}

// ---------- HTML ----------
// Tables and inline styles, because that's what every email app shows properly. Outlook on Windows ignores the round corners.

const INK = "#17124a";
const FONT = "font-family:'Atkinson Hyperlegible Next',Verdana,Arial,sans-serif;";
const P = (words: string, style = "") => `<p style="margin:0 0 14px;${FONT}font-size:18px;line-height:1.55;color:${INK};${style}">${words}</p>`;
const H = (level: 1 | 2 | 3, words: string, style = "") => `<h${level} style="margin:0 0 12px;${FONT}font-weight:800;line-height:1.2;color:${INK};${style}">${words}</h${level}>`;
const SOURCE = (words: string) => P(`Source: ${esc(words)}`, "margin-top:-10px;font-size:16px;color:#404040;");
const row = (cell: string, style = "") => `<tr><td style="padding:28px 28px 14px;${style}">${cell}</td></tr>`;
const button = (href: string, words: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 16px;"><tr><td bgcolor="#fcd34d" style="border-radius:14px;"><a href="${esc(href)}" style="display:inline-block;padding:16px 26px;${FONT}font-size:18px;font-weight:700;color:${INK};text-decoration:none;">${words}</a></td></tr></table>`;
const link = (href: string, words: string, colour = INK) => `<a href="${esc(href)}" style="color:${colour};font-weight:700;text-decoration:underline;">${words}</a>`;
const disc = (n: number, bg: string, colour: string) =>
  `<td width="44" valign="top" style="padding:0 14px 0 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="40" height="40" align="center" bgcolor="${bg}" style="border-radius:20px;${FONT}font-size:20px;font-weight:800;color:${colour};">${n}</td></tr></table></td>`;

/** The street at dusk, as a row of windows. Some have their lights on. */
const WINDOWS = `<table role="presentation" aria-hidden="true" width="100%" cellpadding="0" cellspacing="5" border="0"><tr>${[1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1].map((lit) => `<td height="20" bgcolor="${lit ? "#ffd3a0" : "#3b2f9a"}" style="font-size:0;line-height:0;">&nbsp;</td>`).join("")}</tr></table>`;

const headHtml = (s: Story, i: number) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${disc(i + 1, INK, "#ffe9c4")}<td valign="top">${P(WAYS[s.by].label, "margin-bottom:2px;font-size:16px;font-weight:700;color:#5b21b6;")}${H(2, esc(s.title), "font-size:26px;")}</td></tr></table>`;

function storyHtml(e: Edition, o: EmailOptions, s: Story, i: number): string {
  const facts = i === 0 ? s.facts : s.facts.slice(0, 2);
  return row(
    headHtml(s, i) +
      P(`<strong style="color:#5b21b6;">The trick:</strong> ${esc(s.trick)}`, "font-weight:600;") +
      facts.map((f) => P(esc(f.text)) + SOURCE(sourcesOf(s, f))).join("") +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 18px;"><tr><td bgcolor="#312e81" style="border-radius:18px;padding:22px 22px 8px;">${H(3, "What to do", "font-size:20px;color:#ffffff;")}` +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${s.todo.map((t, n) => `<tr>${disc(n + 1, "#ffffff", "#312e81")}<td valign="top">${P(esc(t), "padding-top:5px;color:#ffffff;font-weight:600;")}</td></tr>`).join("")}</table></td></tr></table>` +
      (i === 0 ? button(page(e, o, s.id), "See one, and how to spot it") : P(link(page(e, o, s.id), "See one, and how to spot it"))),
    i ? "border-top:2px solid #ddd6fe;" : "",
  );
}

/** The peek a free reader gets: the same as on the page (peek.ts). */
function lockedHtml(o: EmailOptions, s: Story, i: number): string {
  const p = peek(s);
  return row(
    headHtml(s, i) +
      P(esc(p.opening)) + SOURCE(p.sources.map(sourceText).join(" and ")) +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 18px;"><tr><td bgcolor="#f1edff" style="border-radius:18px;padding:20px 22px 6px;">${H(3, "With a plan you also get", "font-size:19px;")}${p.inside.map((t) => P(`&#10003;&nbsp; ${esc(t)}`, "margin-bottom:8px;")).join("")}${P(link(`${o.site}/radar#plans`, "See the plans"), "padding-top:6px;")}</td></tr></table>`,
    "border-top:2px solid #ddd6fe;",
  );
}

const shortsHtml = (title: string, list: (Short & { when?: string })[]) =>
  list.length
    ? row(H(2, title, "font-size:24px;") + list.map((s) => H(3, `${s.when ? `${esc(s.when)}: ` : ""}${esc(s.title)}`, "margin-bottom:4px;font-size:19px;") + P(esc(s.text)) + SOURCE(sourceText(s.source))).join(""), "border-top:2px solid #ddd6fe;")
    : "";

function html(e: Edition, o: EmailOptions, subject: string): string {
  const [first, ...others] = e.stories;
  const rest = o.all
    ? others.map((s, i) => storyHtml(e, o, s, i + 1)).join("") + shortsHtml("Still going round", e.also) + shortsHtml("Coming up", e.ahead) + (e.word ? row(H(2, "A word from Jamal", "font-size:24px;") + P(esc(e.word)), "border-top:2px solid #ddd6fe;") : "")
    : others.map((s, i) => lockedHtml(o, s, i + 1)).join("");
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light">
<title>${esc(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#ece7ff;">
<div style="display:none;max-height:0;overflow:hidden;">This week: ${e.stories.map((s) => esc(lower(s.title))).join("; ")}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ece7ff"><tr><td align="center" style="padding:20px 10px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="max-width:600px;border-radius:24px;overflow:hidden;">
<tr><td bgcolor="${INK}" style="padding:30px 28px 0;background:linear-gradient(${INK},#5b3aa8);">
${P(BRAND, "margin-bottom:18px;font-weight:700;color:#ffffff;")}
${H(1, "Scam Radar", "margin-bottom:6px;font-size:40px;color:#ffffff;")}
${P(`Week of ${dayText(e.week, true)}`, "color:#ffffff;")}
${WINDOWS}
</td></tr>
${storyHtml(e, o, first, 0)}
${rest}
${o.all ? row(H(2, "You're up to date", "font-size:24px;") + P(esc(upToDate(e))), "border-top:2px solid #ddd6fe;") : ""}
${row(H(2, "Send this to your family", "font-size:24px;") + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:14px;"><tr><td bgcolor="#6d28d9" style="border-radius:20px 20px 4px 20px;padding:18px 20px 4px;">${P(esc(e.share), "color:#ffffff;")}</td></tr></table>`, "border-top:2px solid #ddd6fe;")}
${row(P(`<strong>${PROMISE}</strong> ${esc(typeIt(o))}`) + P(`${WHY} ${link(o.stop, "Stop these emails")}`, "font-size:16px;"), "background:#f5f3ff;")}
</table>
</td></tr></table>
</body>
</html>`;
}
