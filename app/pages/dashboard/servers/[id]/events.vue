<template>
  <EventLog :server-id="id" />
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const id = useRoute().params.id as string;
const servers = useServers();

onMounted(() => {
  servers.activeId = id;
});
</script>
