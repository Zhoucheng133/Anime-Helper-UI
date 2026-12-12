export type TagTheme = 'default' | 'blue' | 'purple';

export interface TitleTag {
  label: string;
  theme?: TagTheme;
  icon?: string;
}

const TECHNICAL_TOKEN = /(?:4320|2160|1440|1080|720|480)p|\d{3,4}\s*[x×]\s*\d{3,4}|WEB-?DL|WebRip|BDRip|BluRay|TVRip|HDTV|DVD|MP4|MKV|AVI|AVC|HEVC|AAC|FLAC|DTS|x264|x265|10bit|Ma10p|双语|简日|繁日|简繁|简体|繁体|内嵌|外挂|字幕|招募|新番|CHS|CHT|BIG5|字幕(?:组|社|組)/i;

/**
 * 从标题中识别 Tag：
 * 第一行：字幕组、集数
 * 第二行（底部）：分辨率、片源、字幕语言、封装格式
 */
export function parseTitleTags(title: string): { top: TitleTag[]; bottom: TitleTag[] } {
  const tokens = bracketTokens(title);

  const group = parseGroup(title);
  const episode = parseEpisode(title, tokens);

  const resolution = parseResolution(title);
  const source = parseSource(title);
  const language = tokens.find((token) => token !== group && /(?:双语|简日|繁日|简繁|简体|繁体|简中|繁中|内嵌|外挂|字幕|chs|cht|big5)/i.test(token)) ?? "";
  const container = parseContainer(title);

  const top: TitleTag[] = [];
  if (group) top.push({ label: group, icon: 'fa-solid fa-users', theme: 'blue' });
  if (episode) top.push({ label: episode, theme: 'purple' });

  const bottom: TitleTag[] = [];
  for (const tag of [{ label: resolution }, { label: source }, { label: language }, { label: container }]) {
    if (tag.label && !bottom.some((item) => item.label === tag.label)) bottom.push(tag);
  }

  return { top, bottom };
}

/**
 * 从发布标题中解析剧名，例如：
 * [Lilith-Raws] Kusuriya no Hitorigoto - 24 [1080p][WEB-DL] -> Kusuriya no Hitorigoto
 * 【喵萌奶茶屋】★10月新番★[葬送的芙莉莲][01][1080p] -> 葬送的芙莉莲
 */
export function parseAnimeTitle(title: string): string {
  let text = title.trim();

  // 去掉字幕组
  const group = parseGroup(title);
  if (group) {
    const escaped = escapeRegExp(group);
    text = text
      .replace(new RegExp(`^\\s*[\\[【]\\s*${escaped}\\s*[\\]】]\\s*`), "")
      .replace(new RegExp(`^\\s*★\\s*${escaped}\\s*★\\s*`), "")
      .replace(new RegExp(`^\\s*${escaped}\\s*★?\\s*`), "");
  }

  // 去掉季度/新番标记
  text = text
    .replace(/[★☆]\s*\d{1,2}月新番\s*[★☆]/g, " ")
    .replace(/\d{1,2}月新番/g, " ")
    .replace(/[★☆]\s*新番\s*[★☆]/g, " ")
    .trim();

  // 从第一个集数或技术标签处截断
  const cut = findCutIndex(text);
  let result = trimSeparators((cut >= 0 ? text.slice(0, cut) : text)
    .replace(/[★☆]/g, " ")
    .replace(/[\[\]【】]/g, " ")
    .replace(/\s+/g, " ")
    .trim());

  // 去掉结尾可能残留的纯集数
  result = trimSeparators(result.replace(/(?:\s|^)\d{1,4}(?:v\d+)?$/i, ""));

  // 截断后为空时，从方括号内容里挑一个最长的非技术内容兜底
  if (!result) {
    const candidates = bracketTokens(title).filter((token) => token !== group && !isTechnicalToken(token));
    const fallback = candidates.sort((a, b) => b.length - a.length)[0] ?? (isTechnicalToken(group) ? "" : group);
    result = trimSeparators(fallback);
  }

  return result || title;
}

function isTechnicalToken(token: string): boolean {
  const episode = /^(?:S\d{1,2}E\d{1,4}|\d{1,3}(?:v\d+)?(?:\s*[-–—~～]\s*\d{1,3}(?:v\d+)?)?)\s*(?:合集|全集|Fin)?$/i;
  return episode.test(token) || TECHNICAL_TOKEN.test(token);
}

function bracketTokens(title: string): string[] {
  return Array.from(title.matchAll(/[\[【]([^\]】]+)[\]】]/g), (match) => match[1].trim());
}

/**
 * 字幕组识别：
 * [xxx字幕组]、【xxx字幕组】、★xxx字幕组★、xxx字幕组★
 * 都没有时兜底取标题开头的第一个 [] / 【】 内容
 */
function parseGroup(title: string): string {
  const bracket = title.match(/[\[【]\s*([^\]】]*?字幕(?:组|社|組)[^\]】]*?)\s*[\]】]/);
  const star = title.match(/★\s*([^★]{1,30}?字幕(?:组|社|組))\s*★/);
  const loose = title.match(/([^\s★\[\]【】]{1,30}?字幕(?:组|社|組))/);
  const first = title.match(/^\s*[\[【]([^\]】]+)[\]】]/)?.[1];

  return (bracket?.[1] ?? star?.[1] ?? loose?.[1] ?? first ?? "")
    .replace(/^[★☆\s]+|[★☆\s]+$/g, "");
}

/**
 * 集数识别，返回用于展示的文案：
 * - 第01话 / 第01-12话
 * - S01E10
 * - E01 / EP01 / E01-E12
 * - - 12
 * - [01] / [01v2] / [01-12] / [01-12合集]
 */
function parseEpisode(title: string, tokens: string[]): string {
  const formatRange = (start: string, end?: string) => `${start}${end ? `-${end}` : ""}`;

  const seasonEpisode = title.match(/(?:^|[^0-9a-z])S(\d{1,2})E(\d{1,4})(?:v\d+)?(?=$|[^0-9a-z])/i);
  if (seasonEpisode) return `S${seasonEpisode[1]}E${seasonEpisode[2]}`;

  const chinese = title.match(/第\s*(\d{1,4})(?:\s*[-–—~～]\s*(\d{1,4}))?\s*[话話集]/);
  if (chinese) return `第${formatRange(chinese[1], chinese[2])}话`;

  const english = title.match(/(?:^|[^0-9a-z])EP?(\d{1,4})(?:v\d+)?(?:\s*[-–—~～]\s*EP?(\d{1,4})(?:v\d+)?)?(?=$|[^0-9a-z])/i);
  if (english) return `第${formatRange(english[1], english[2])}话`;

  const seasonRange = title.match(/S(\d{1,2})\s*[^\d]{0,4}\s*(\d{1,4})\s*[-–—~～]\s*(\d{1,4})/i);
  if (seasonRange) return `第${formatRange(seasonRange[2], seasonRange[3])}话`;

  const dash = title.match(/(?:^|\s)-\s*(\d{1,4})(?:v\d+)?(?:\s*[-–—~～]\s*(\d{1,4})(?:v\d+)?)?(?=\s|$|\[|【|\(|合集|全集|Fin)/);
  if (dash) return `第${formatRange(dash[1], dash[2])}话`;

  const token = tokens
    .map((item) => item.replace(/(?:合集|全集|Fin)$/i, "").trim())
    .find((item) => /^\d{1,3}(?:v\d+)?(?:\s*[-–—~～]\s*\d{1,3}(?:v\d+)?)?$/.test(item));
  if (token) return `第${token.replace(/v\d+/gi, "").replace(/\s*[-–—~～]\s*/g, "-")}话`;

  const ranges = Array.from(
    title.matchAll(/(?:\s|\||｜)(\d{1,4})\s*[-–—~～]\s*(\d{1,4})(?=\s*$|\s*[\[【(])/g),
  );
  const range = ranges[ranges.length - 1];
  return range ? `第${formatRange(range[1], range[2])}话` : "";
}

/**
 * 分辨率统一显示为高度 p：
 * 1080p / 1920x1080 -> 1080p
 * 4K / 3840x2160 -> 2160p
 */
function parseResolution(title: string): string {
  const dimension = title.match(/(?:^|[^0-9a-z])(\d{3,4})\s*[x×]\s*(\d{3,4})(?=$|[^0-9a-z])/i);
  if (dimension) return `${dimension[2]}p`;

  const preset = title.match(/(?:^|[^0-9a-z])((?:4320|2160|1440|1080|720|480)p|[48]k)(?=$|[^0-9a-z])/i);
  if (!preset) return "";

  const value = preset[1].toLowerCase();
  if (value === "4k") return "2160p";
  if (value === "8k") return "4320p";
  return value;
}

function parseSource(title: string): string {
  const patterns: Array<[RegExp, string]> = [
    [/web-?dl/i, "WEB-DL"],
    [/webrip/i, "WebRip"],
    [/\bweb\b/i, "WEB"],
    [/bdrip/i, "BDRip"],
    [/bluray/i, "BluRay"],
    [/tvrip/i, "TVRip"],
    [/hdtv/i, "HDTV"],
    [/dvdrip/i, "DVDRip"],
    [/\bbd\b/i, "BD"],
    [/\bdvd\b/i, "DVD"],
  ];

  return patterns.find(([pattern]) => pattern.test(title))?.[1] ?? "";
}

function parseContainer(title: string): string {
  const match = title.match(/\b(mp4|mkv|avi)\b/i);
  return match ? match[1].toUpperCase() : "";
}

function findCutIndex(text: string): number {
  const patterns: RegExp[] = [
    /\bS\d{1,2}E\d{1,4}(?:v\d+)?\b/i,
    /\bS\d{1,2}\b(?=\s*[|｜/+＋]|\s|$)/i,
    /第\s*\d{1,4}(?:\s*[-–—~～]\s*\d{1,4})?\s*[话話集]/,
    /\bEP?\d{1,4}(?:v\d+)?(?:\s*[-–—~～]\s*EP?\d{1,4}(?:v\d+)?)?\b/i,
    /(?:\s|\||｜)\d{1,4}\s*[-–—~～]\s*\d{1,4}(?=\s*$|\s*[\[【(])/,
    /(?:^|\s)-\s*\d{1,4}(?:v\d+)?(?:\s*[-–—~～]\s*\d{1,4}(?:v\d+)?)?(?=\s|$|\[|【|\(|合集|全集|Fin)/,
    /[\[【]\s*\d{1,3}(?:v\d+)?(?:\s*[-–—~～]\s*\d{1,3}(?:v\d+)?)?\s*(?:合集|全集|Fin)?\s*[\]】]/i,
    /[\[【][^\]】]*(?:(?:4320|2160|1440|1080|720|480)p|\d{3,4}\s*[x×]\s*\d{3,4})[^\]】]*[\]】]/i,
    /[\[【][^\]】]*(?:WEB-?DL|WebRip|BDRip|BluRay|TVRip|HDTV|DVD|MP4|MKV|AVI)[^\]】]*[\]】]/i,
    /[\[【][^\]】]*(?:双语|简日|繁日|简繁|简体|繁体|内嵌|外挂|字幕|招募|新番)[^\]】]*[\]】]/i,
    /[\[【][^\]】]*(?:AVC|HEVC|AAC|FLAC|DTS|x264|x265|10bit|Ma10p|Baha|Bilibili|Netflix|CR)[^\]】]*[\]】]/i,
  ];

  let cut = -1;
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (match && (cut === -1 || match.index < cut)) cut = match.index;
  }
  return cut;
}

function trimSeparators(value: string): string {
  return value
    .replace(/^[\s\-–—_~～:：|/\\.,、]+|[\s\-–—_~～:：|/\\.,、]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
