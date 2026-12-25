<template>
  <fieldset ref="list" class="flex flex-col gap-2">
    <legend class="mb-1.5 text-sm font-medium">{{ $t("project.aliases") }}</legend>
    <div v-for="(alias, i) in aliases" :key="alias.id" class="flex gap-2">
      <!-- `required` alone would accept only spaces -->
      <UIInput
        v-model="alias.name"
        class="min-w-0 grow"
        pattern=".*\S.*"
        :title="$t('project.aliasEmpty')"
        :aria-label="$t('project.aliasNumber', { n: i + 1 })"
        required
      />
      <UIButton
        size="icon"
        variant="ghost"
        :aria-label="$t('project.removeAlias', { name: alias.name })"
        @click="aliases.splice(i, 1)"
      >
        <Icon name="i-lucide-x" class="size-4" />
      </UIButton>
    </div>
    <UIButton size="sm" variant="outline" class="self-start" @click="add">
      <Icon name="i-lucide-plus" class="size-4" />
      {{ $t("project.addAlias") }}
    </UIButton>
  </fieldset>
</template>

<script setup lang="ts">
const aliases = defineModel<{ id: number; name: string }[]>({ required: true });
const list = useTemplateRef("list");

async function add() {
  const id = Math.max(-1, ...aliases.value.map((alias) => alias.id)) + 1;

  aliases.value.push({ id, name: "" });
  await nextTick();
  [...(list.value?.querySelectorAll("input") ?? [])].at(-1)?.focus();
}
</script>
