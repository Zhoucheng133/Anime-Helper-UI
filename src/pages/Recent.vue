<template>
  <div class="page">
    <div class="topbar">
      <Select size="small" :options="typeOptions" v-model="type" optionLabel="name" option-value="code" :fluid="false" @change="load"/>
      <InputText size="small" v-model="searchKey"/>
      <Button variant="text" size="small" @click="refresh" style="width: 35px; height: 35px;" icon="pi pi-refresh" v-tooltip.left="'刷新'" />
    </div>
    <div v-if="loading" class="empty">
      <div class="add_tip">
        <i class="pi pi-spin pi-spinner" style="font-size: 20px"></i> 
        <div style="margin-left: 10px;">正在加载中...</div>
      </div>
    </div>
    <div v-else class="item_list">
      <RecentCard
        v-for="item in searchRecnt"
        :key="item.magnet"
        :item="item"
        @copy="copyHandler"
        @add="addHandler"
      />
    </div>
  </div>
  <Add ref="addRef"/>
  <Copy ref="copyRef"/>
</template>

<script lang="ts" setup >
import { Button, InputText, Select, useToast } from 'primevue';
import recentStore, { type DownloadItem } from '../store/recent';
import { computed, onMounted, ref } from 'vue';
import Add from '../components/recent/Add.vue';
import Copy from '../components/recent/Copy.vue';
import RecentCard from '../components/recent/Card.vue';
const toast=useToast();
const addRef=ref();
const searchKey=ref("");
const loading=ref(false);
const recent=recentStore();

document.title="AnimeHelper | 最近更新";

const type=ref("kisssub");
const typeOptions=[
  {name: "Kisssub", code: "kisssub"},
  {name: "Mikan", code: "mikan"}
]

const searchRecnt=computed(()=>{
  if(searchKey.value==""){
    return recent.list;
  }
  return recent.list.filter((item: DownloadItem)=>{
    return item.title.includes(searchKey.value);
  });
});

async function load(){
  // loadingRef.value.loadingHandler(true, "获取最近更新列表");
  loading.value=true;
  await recent.getList(type.value);
  loading.value=false;
  // loadingRef.value.loadingHandler(false, "获取最近更新列表");
}

async function refresh(){
  loading.value=true;
  await recent.getList(type.value);
  loading.value=false;
  toast.add({ severity: 'success', summary: '刷新成功', detail: '最近更新已刷新', life: 3000 });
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

onMounted(async ()=>{
  load();
})

</script>

<style scoped>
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
.topbar{
  margin-top: 10px;
  display: grid;
  grid-template-columns: 130px 1fr 35px;
  gap: 10px;
  align-items: center;
}
@media screen and (max-width: 600px) {
  .topbar {
    grid-template-columns: 100px 1fr 35px;
    gap: 6px;
  }
}
.item_list{
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
</style>