<template>
  <div class="recent_card">
    <div class="recent_card_meta">
      <div class="recent_card_tags" v-if="titleTags.top.length">
        <RecentTag
          v-for="(tag, index) in titleTags.top"
          :key="`top-${index}`"
          :theme="tag.theme"
          :icon="tag.icon"
        >{{ tag.label }}</RecentTag>
      </div>
      <div class="recent_card_info">
        <span class="recent_card_info_item">
          <i class="fa-regular fa-clock" />
          {{ dayjs(item.time).format("YYYY-MM-DD HH:mm") }}
        </span>
        <span class="recent_card_info_item" v-if="item.length">
          <i class="fa-regular fa-hard-drive"></i>
          {{ formatBytes(item.length) }}
        </span>
      </div>
    </div>

    <div class="recent_card_body">
      <div class="recent_card_title line-clamp-2" v-tooltip.top="{ value: item.title, showDelay: 500 }">
        {{ item.title }}
      </div>
      <ButtonGroup class="recent_card_actions">
        <Button severity="secondary" icon="pi pi-link" size="small" style="font-size: 12px;" v-tooltip.top="'磁力链接'" @click="emit('copy', item)" />
        <Button severity="secondary" label="添加至" size="small" style="font-size: 12px;" v-tooltip.top="'添加至下载器'" @click="emit('add', item)" />
        <Button severity="secondary" size="small" v-tooltip.top="'下载'" @click="downloadHandler">
          <i class="pi pi-download" style="font-size: 12px;" />
        </Button>
      </ButtonGroup>
    </div>

    <div class="recent_card_tags" v-if="titleTags.bottom.length">
      <RecentTag
        v-for="(tag, index) in titleTags.bottom"
        :key="`bottom-${index}`"
        :theme="tag.theme"
        :icon="tag.icon"
      >{{ tag.label }}</RecentTag>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import { Button, ButtonGroup, useConfirm } from 'primevue';
import dayjs from 'dayjs';
import recentStore, { type DownloadItem } from '../../store/recent';
import RecentTag from './Tag.vue';

type TagTheme = 'default' | 'blue' | 'purple';

interface TitleTag {
  label: string;
  theme?: TagTheme;
  icon?: string;
}

const props = defineProps<{
  item: DownloadItem;
}>();

const emit = defineEmits<{
  (e: 'copy', item: DownloadItem): void;
  (e: 'add', item: DownloadItem): void;
}>();

const confirm = useConfirm();
const recent = recentStore();

const titleTags = computed(() => parseTitleTags(props.item.title));

/**
 * 从标题中识别 Tag：
 * 第一行：字幕组、集数
 * 第二行（底部）：分辨率、片源、字幕语言、封装格式
 */
function parseTitleTags(title: string): { top: TitleTag[]; bottom: TitleTag[] } {
  // 取出标题里所有 [] / 【】 中的内容
  const tokens = Array.from(title.matchAll(/[\[【]([^\]】]+)[\]】]/g), (match) => match[1].trim());

  const group = parseGroup(title);
  const episode = parseEpisode(title, tokens);

  const resolution = parseResolution(title);

  const sourcePatterns: Array<[RegExp, string]> = [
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
  const source = sourcePatterns.find(([pattern]) => pattern.test(title))?.[1] ?? "";

  const language = tokens.find((token) => token !== group && /(?:双语|简日|繁日|简繁|简体|繁体|简中|繁中|内嵌|外挂|字幕|chs|cht|big5)/i.test(token)) ?? "";

  const containerMatch = title.match(/\b(mp4|mkv|avi)\b/i);
  const container = containerMatch ? containerMatch[1].toUpperCase() : "";

  const top: TitleTag[] = [];
  if (group) top.push({ label: group, icon: 'fa-solid fa-users', theme: 'blue' });
  if (episode) top.push({ label: episode, theme: 'purple' });

  const bottom: TitleTag[] = [];
  const bottomTags: TitleTag[] = [
    { label: resolution },
    { label: source },
    { label: language },
    { label: container },
  ];
  for (const tag of bottomTags) {
    if (tag.label && !bottom.some((item) => item.label === tag.label)) bottom.push(tag);
  }

  return { top, bottom };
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

  const dash = title.match(/(?:^|\s)-\s*(\d{1,4})(?:v\d+)?(?=\s|$|\[)/);
  if (dash) return `第${dash[1]}话`;

  const token = tokens
    .map((item) => item.replace(/(?:合集|全集|Fin)$/i, "").trim())
    .find((item) => /^\d{1,3}(?:v\d+)?(?:\s*[-–—~～]\s*\d{1,3}(?:v\d+)?)?$/.test(item));

  return token ? `第${token.replace(/v\d+/gi, "").replace(/\s*[-–—~～]\s*/g, "-")}话` : "";
}

/**
 * 分辨率识别：
 * 支持 1080p / 2160p / 4K / 8K，以及 1920x1080 / 3840×2160 这类写法
 */
function parseResolution(title: string): string {
  const dimension = title.match(/(?:^|[^0-9a-z])(\d{3,4})\s*[x×]\s*(\d{3,4})(?=$|[^0-9a-z])/i);
  if (dimension) return `${dimension[1]}x${dimension[2]}`;

  const preset = title.match(/(?:^|[^0-9a-z])((?:4320|2160|1440|1080|720|480)p|[48]k)(?=$|[^0-9a-z])/i);
  return preset ? preset[1].toLowerCase().replace(/k$/, "K") : "";
}

const downloadHandler = (event: MouseEvent) => {
  confirm.require({
    target: event.currentTarget as HTMLElement,
    message: '你确定要下载它吗',
    rejectProps: {
      label: '取消',
      severity: 'secondary',
      outlined: true,
      size: "small"
    },
    acceptProps: {
      size: "small",
      label: '下载',
    },
    accept: () => recent.download(props.item.url),
  });
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';

  const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / Math.pow(1024, i);
  const formatted = parseFloat(value.toFixed(2)).toString();

  return `${formatted} ${sizes[i]}`;
}
</script>

<style scoped>
.recent_card{
  padding: 12px 16px;
  border: 1px solid var(--p-surface-200);
  border-radius: 10px;
  background: var(--p-surface-0);
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: border-color .2s, box-shadow .2s;
  user-select: none;
}
/* .recent_card:hover{
  box-shadow: 0 4px 12px rgba(0, 0, 0, .06);
} */
.helper-page-dark .recent_card{
  border-color: var(--p-surface-700);
  background: var(--p-surface-900);
}
.helper-page-dark .recent_card:hover{
  box-shadow: 0 4px 12px rgba(0, 0, 0, .4);
}
.recent_card_meta{
  display: flex;
  align-items: center;
  justify-content: flex-start;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  color: var(--p-text-muted-color);
  user-select: none;
}
.recent_card_tags{
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.recent_card_info{
  display: flex;
  align-items: center;
  gap: 10px;
}
.recent_card_info_item{
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}
.recent_card_info_item i{
  font-size: 12px;
}
.recent_card_body{
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}
.recent_card_title{
  flex: 1;
  min-width: 0;
  font-size: .95rem;
  font-weight: 500;
  color: var(--p-text-color);
  user-select: text;
}
.recent_card_actions{
  flex: 0 0 auto;
  margin-left: auto;
}
</style>
