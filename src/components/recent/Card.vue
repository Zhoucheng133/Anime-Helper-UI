<template>
  <div class="recent_card" :class="{ recent_card_mobile: mobile }">
    <div class="recent_card_main">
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

      <div class="recent_card_titles">
        <div class="recent_card_title line-clamp-2" v-tooltip.top="{ value: item.title, showDelay: 500 }">
          {{ displayTitle }}
        </div>
        <div
          v-if="!showFullTitle"
          class="recent_card_subtitle"
          v-tooltip.top="{ value: item.title, showDelay: 500 }"
        >{{ item.title }}</div>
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
    
    <ButtonGroup class="recent_card_actions">
      <Button severity="secondary" variant="outlined" @click="emit('copy', item)" style="font-size: 13px;" :size="mobile?'small':'large'">
        <div class="flex items-center">
          <i class="fa-solid fa-magnet"></i>
          <div class="ml-1">磁力</div>
        </div>
      </Button>
      <Button severity="secondary" variant="outlined" style="font-size: 13px;" @click="emit('add', item)" :size="mobile?'small':'large'">
        <div class="flex items-center">
          <i class="fa-solid fa-plus"></i>
          <div class="ml-1">添加</div>
        </div>
      </Button>
      <Button severity="secondary" variant="outlined" v-tooltip.top="'下载'" @click="downloadHandler" :size="mobile?'small':'large'">
        <i class="fa-solid fa-download" style="font-size: 12px;" />
      </Button>
    </ButtonGroup>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import Store from '../../store';
import { Button, ButtonGroup, useConfirm } from 'primevue';
import dayjs from 'dayjs';
import recentStore, { type DownloadItem } from '../../store/recent';
import { parseAnimeTitle, parseTitleTags } from '../../utils/title';
import RecentTag from './Tag.vue';
import { storeToRefs } from 'pinia';

const store=Store();
const { mobile }=storeToRefs(store);

const props = withDefaults(defineProps<{
  item: DownloadItem;
  showFullTitle?: boolean;
}>(), {
  showFullTitle: false,
});

const emit = defineEmits<{
  (e: 'copy', item: DownloadItem): void;
  (e: 'add', item: DownloadItem): void;
}>();

const confirm = useConfirm();
const recent = recentStore();

const displayTitle = computed(() => props.showFullTitle ? props.item.title : parseAnimeTitle(props.item.title));
const titleTags = computed(() => parseTitleTags(props.item.title));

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
  display: flex;
  align-items: center;
  gap: 16px;
  user-select: none;
}
.recent_card + .recent_card{
  border-top: 1px solid var(--p-surface-200);
}
.helper-page-dark .recent_card + .recent_card{
  border-color: var(--p-surface-700);
}
.recent_card_main{
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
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
.recent_card_titles{
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.recent_card_title{
  width: fit-content;
  min-width: 0;
  max-width: 100%;
  font-size: .95rem;
  font-weight: 500;
  color: var(--p-text-color);
  user-select: text;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.recent_card_subtitle{
  min-width: 0;
  font-size: 12px;
  color: var(--p-text-muted-color);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  user-select: none;
}
.recent_card_actions{
  flex: 0 0 auto;
  align-self: center;
}
.recent_card_mobile{
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
}
.recent_card_mobile .recent_card_actions{
  align-self: flex-end;
}
</style>
