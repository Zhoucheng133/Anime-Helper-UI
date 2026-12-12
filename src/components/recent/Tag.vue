<template>
  <span class="recent_tag" :class="`recent_tag_${theme}`">
    <i v-if="icon" :class="icon" />
    <span class="recent_tag_text"><slot /></span>
  </span>
</template>

<script lang="ts" setup>
withDefaults(defineProps<{
  theme?: 'default' | 'blue' | 'purple';
  icon?: string;
}>(), {
  theme: 'default',
  icon: '',
});
</script>

<style scoped>
.recent_tag{
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  height: 20px;
  padding: 0 7px;
  border-radius: 5px;
  font-size: 11px;
  line-height: 1;
  white-space: nowrap;
  user-select: none;
}
.recent_tag_text{
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.recent_tag i{
  font-size: 10px;
  flex-shrink: 0;
}
.recent_tag_default{
  color: var(--p-surface-600);
  background: var(--p-surface-100);
}
.recent_tag_blue{
  color: #4f7a9b;
  background: #eef5fa;
}
.recent_tag_purple{
  color: #786890;
  background: #f3f0f8;
}
.helper-page-dark .recent_tag_default{
  color: var(--p-surface-400);
  background: var(--p-surface-800);
}
.helper-page-dark .recent_tag_blue{
  color: #9bb8cd;
  background: rgba(79, 122, 155, .22);
}
.helper-page-dark .recent_tag_purple{
  color: #bfb0d4;
  background: rgba(120, 104, 144, .24);
}
</style>
