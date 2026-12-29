<template>
  <h1 class="text-xl font-semibold">{{ $t("nav.users") }}</h1>
  <SearchInput v-model="search" :loading="pending" :label="$t('user.search')" />
  <LoadingBlocks v-if="pending && users.length === 0" :count="6" block="h-16" />
  <ul
    v-if="users.length"
    class="divide-y rounded-lg border bg-card transition-opacity"
    :class="{ 'opacity-60': pending }"
    :aria-busy="pending"
  >
    <li
      v-for="user in users"
      :key="user.id"
      class="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-5"
    >
      <NameAvatar :name="user.username" :image="user.avatar" />
      <div class="min-w-0 grow basis-28 text-sm">
        <p class="font-semibold wrap-anywhere">
          {{ user.username }}
          <UIBadge v-if="user.kind !== 'USER'" accent class="ms-1">
            {{ $t("user.admin") }}
          </UIBadge>
        </p>
        <p class="text-xs wrap-anywhere text-muted-foreground">
          <template v-if="user.discord">{{ user.discord.id }} · </template>
          {{
            $t(user.registered ? "user.joined" : "user.ghost", {
              date: new Date(user.created).toLocaleDateString(locale),
            })
          }}
        </p>
      </div>
      <div class="ms-auto flex gap-1">
        <UIButton
          icon="pencil"
          size="sm"
          variant="outline"
          :aria-label="$t('member.editName', { name: user.username })"
          @click="edit(user)"
        >
          {{ $t("common.edit") }}
        </UIButton>
        <ConfirmDialog
          v-if="user.kind === 'USER'"
          :title="$t('user.deleteTitle', { name: user.username })"
          :text="$t('user.deleteText')"
          :typed="user.username"
          :action="$t('user.delete')"
          :run="() => remove(user.id)"
        >
          <UIButton
            icon="trash-2"
            size="sm"
            variant="ghost"
            :aria-label="$t('user.deleteName', { name: user.username })"
          >
            {{ $t("common.remove") }}
          </UIButton>
        </ConfirmDialog>
      </div>
    </li>
  </ul>
  <EmptyState
    v-if="!pending && users.length === 0"
    icon="i-lucide-users"
    :text="$t('user.none')"
  />
  <PageButtons :page :count :has-next="hasNext" :pending @open="open" />

  <UIDialog v-model:open="isEditing" :title="$t('user.edit')">
    <form class="flex flex-col gap-4" @submit.prevent="save.submit">
      <UIField
        v-model="name"
        :label="$t('account.username')"
        minlength="3"
        maxlength="128"
        required
      />
      <FormError :text="save.error.value" />
      <DialogActions :pending="save.pending.value" @cancel="isEditing = false" />
    </form>
  </UIDialog>
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const { t, locale } = useI18n();
const auth = useAuth();

const search = ref("");
const {
  rows: users,
  page,
  count,
  hasNext,
  pending,
  open,
  reloadWithout,
} = usePages(
  async (cursor) =>
    (await auth.request(UsersQuery, { search: search.value, cursor })).users,
);
const isEditing = ref(false);
const name = ref("");
let editing = "";

function edit(user: ListedUser) {
  editing = user.id;
  name.value = user.username;
  save.error.value = undefined;
  isEditing.value = true;
}

const save = useSubmit(async () => {
  const { updateUser } = await auth.request(RenameOtherUserMutation, {
    id: editing,
    username: name.value,
  });

  users.value = users.value.map((user) =>
    user.id === editing ? { ...user, username: updateUser.username } : user,
  );
  isEditing.value = false;
});

async function remove(id: string) {
  await auth.request(DeleteUserMutation, { id });
  await reloadWithout(id);
}

watchDebounced(search, () => open(), { debounce: 250 });
onMounted(() => open());
useHead({ title: () => t("nav.users") });
</script>
