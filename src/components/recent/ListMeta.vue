<template>
  <div class="list_meta">
    <span class="list_meta_count">共 {{ count }} 条</span>
    <div class="list_meta_tabs" role="tablist">
      <button
        type="button"
        role="tab"
        class="list_meta_tab"
        :class="{ active: !fullTitle }"
        :aria-selected="!fullTitle"
        @click="fullTitle = false"
      >剧名</button>
      <button
        type="button"
        role="tab"
        class="list_meta_tab"
        :class="{ active: fullTitle }"
        :aria-selected="fullTitle"
        @click="fullTitle = true"
      >完整标题</button>
    </div>
  </div>
</template>

<script lang="ts" setup>
defineProps<{
  count: number;
}>();

const fullTitle = defineModel<boolean>('fullTitle', { default: false });
</script>

<style scoped>
.list_meta{
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: var(--p-text-muted-color);
  user-select: none;
  padding-right: 5px;
  padding-left: 5px;
}
.list_meta_count{
  white-space: nowrap;
}
.list_meta_tabs{
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px;
  border-radius: 8px;
  background: var(--p-surface-100);
}
.helper-page-dark .list_meta_tabs{
  background: var(--p-surface-800);
}
.list_meta_tab{
  appearance: none;
  height: 26px;
  padding: 0 14px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--p-text-muted-color);
  font-size: 13px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background .15s, color .15s;
}
.list_meta_tab:hover{
  color: var(--p-text-color);
}
.list_meta_tab:focus-visible{
  outline: 2px solid var(--p-primary-color);
  outline-offset: 1px;
}
.list_meta_tab.active{
  color: var(--p-text-color);
  background: var(--p-surface-0);
  box-shadow: 0 1px 2px rgba(0, 0, 0, .08);
}
.helper-page-dark .list_meta_tab.active{
  color: var(--p-surface-0);
  background: var(--p-surface-700);
  box-shadow: none;
}
</style>
