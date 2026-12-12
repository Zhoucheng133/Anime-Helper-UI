<template>
  <div class="page">
    <div class="topbar">
      <InputGroup>
        <InputText v-model="searchKey" :fluid="true" placeholder="在这里搜索关键字" @keydown.enter="()=>searchHandler()"/>
        <Button @click="()=>searchHandler()">搜索</Button>
      </InputGroup>
    </div>
    <ListMeta v-model:full-title="showFullTitle" :count="result.length" />
    <div v-if="loading" class="empty">
      <div class="add_tip">
        <i class="pi pi-spin pi-spinner" style="font-size: 20px"></i> 
        <div style="margin-left: 10px;">正在搜索中...</div>
      </div>
    </div>
    <div v-else-if="result.length!=0" class="item_list">
      <RecentCard
        v-for="item in result"
        :key="item.magnet"
        :item="item"
        :show-full-title="showFullTitle"
        @copy="copyHandler"
        @add="addHandler"
      />
    </div>
    <div v-else class="empty">
      <div class="add_tip">
        <div>输入搜索关键词然后点击</div>
        <Tag>搜索</Tag>
        <div>按钮</div>
      </div>
    </div>
    <!-- <Loading ref="loadingRef" /> -->
    <Add ref="addRef"/>
    <Copy ref="copyRef"/>
  </div>
</template>

<script lang="ts" setup>
import { ref } from 'vue';
import { InputText, InputGroup, Button, useToast, Tag } from 'primevue';
import type { DownloadItem } from '../store/recent';
import hostname from '../env/hostname';
import axios from 'axios';
import Store from '../store';
import Add from '../components/recent/Add.vue';
import Copy from '../components/recent/Copy.vue';
import RecentCard from '../components/recent/Card.vue';
import ListMeta from '../components/recent/ListMeta.vue';
// import Loading from '../components/Loading.vue';
const addRef=ref();
const toast=useToast();
const store=Store();

document.title="AnimeHelper | 搜索";

const loading=ref(false);
const showFullTitle=ref(false);

const searchKey = ref("");

const result = ref<DownloadItem[]>([]);


const searchHandler=async (retry=false)=>{
  document.activeElement instanceof HTMLElement &&
  document.activeElement.blur();
  loading.value=true;
  const {data: response}=await axios.get(`${hostname}/api/search/${searchKey.value}`, {
    headers: {
      token: store.token,
    }
  });
  if(response.ok){
    result.value=response.msg;
  }else if(response.msg=="令牌已过期"){
    if(!retry && await store.refreshToken()){
      searchHandler(true);
      return;
    }
  }else{
    toast.add({ severity: 'error', summary: '搜索失败', detail: response.msg, life: 3000 });
  }
  loading.value=false;
}

const copyRef=ref();
const copyHandler=(item: DownloadItem)=>{
  copyRef.value.visible=true;
  copyRef.value.url=item.url;
  copyRef.value.magnet=item.magnet;
}

const addHandler=(item: DownloadItem)=>{
  addRef.value.showAddHandler(item.title);
}

</script>

<style scoped>
.topbar{
  margin-top: 10px;
  width: 100%;
}
.item_list{
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--p-surface-200);
  border-radius: 16px;
  background: var(--p-surface-0);
}
.helper-page-dark .item_list{
  border-color: var(--p-surface-700);
  background: var(--p-surface-900);
}
.empty{
  height: 100%;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  position: absolute;
  z-index: -10;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}
.add_tip{
  display: flex;
  align-items: center;
  margin-top: 10px;
  flex-wrap: wrap;
  justify-content: center;
}
</style>