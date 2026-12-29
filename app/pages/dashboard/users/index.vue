<template>
  <h1 class="text-xl font-semibold">{{ $t("nav.users") }}</h1>
  <div class="flex flex-wrap items-center gap-3">
    <SearchInput v-model="search" :loading="pending" :label="$t('user.search')" />
    <FilterButtons v-model="filter" :label="$t('user.filter')" :options="filters" />
    <UISelect v-model="sort" :aria-label="$t('user.sort')">
      <option v-for="item in SORTS" :key="item" :value="item">
        {{ $t(`user.sorts.${item}`) }}
      </option>
    </UISelect>
  </div>
  <div
    v-if="filter === 'UNUSED' && users.length"
    class="flex flex-wrap items-center gap-3 text-sm"
  >
    <p class="me-auto">{{ $t("user.unusedHint") }}</p>
    <!-- Always all of them, so not while looking for someone -->
    <ConfirmDialog
      v-if="!search.trim()"
      :title="$t('user.deleteUnused', { n: counts?.UNUSED })"
      :text="$t('user.deleteUnusedText')"
      :action="$t('user.deleteUnused', { n: counts?.UNUSED })"
      :run="removeUnused"
    >
      <UIButton icon="trash-2" size="sm" variant="danger">
        {{ $t("user.deleteUnused", { n: counts?.UNUSED }) }}
      </UIButton>
    </ConfirmDialog>
  </div>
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
          <NuxtLink :to="`/dashboard/users/${user.id}`" class="hover:underline">
            {{ user.username }}
          </NuxtLink>
          <UIBadge v-if="user.kind !== 'USER'" accent class="ms-1">
            {{ $t("user.admin") }}
          </UIBadge>
        </p>
        <UserFacts :user />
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

const { t } = useI18n();
const auth = useAuth();
const { tell } = useNotice();

type UserFilter = "ALL" | "REGISTERED" | "GHOST" | "UNUSED" | "ADMIN";
const SORTS: UserSort[] = ["NAME_ASC", "CREATED_AT_DESC"];

const search = ref("");
const filter = ref<UserFilter>("ALL");
const sort = ref<UserSort>("NAME_ASC");
const counts = ref<Record<UserFilter, number>>();
const filters = computed(() =>
  (
    [
      ["ALL", t("project.quickFilters.ALL")],
      ["REGISTERED", t("user.registered")],
      ["GHOST", t("user.ghost")],
      ["UNUSED", t("user.unused")],
      ["ADMIN", t("user.admin")],
    ] as const
  ).map(([value, text]) => ({ value, text, count: counts.value?.[value] })),
);
const {
  rows: users,
  page,
  count,
  hasNext,
  pending,
  open,
  reloadWithout,
} = usePages(async (cursor) => {
  const found = await auth.request(UsersQuery, {
    search: search.value,
    registered: { REGISTERED: true, GHOST: false }[filter.value as string],
    admin: filter.value === "ADMIN" || null,
    unused: filter.value === "UNUSED",
    sort: sort.value,
    cursor,
  });
  const [all, registered] = [found.all.pageInfo.total, found.registered.pageInfo.total];

  counts.value = {
    ALL: all,
    REGISTERED: registered,
    GHOST: all - registered,
    UNUSED: found.unused.pageInfo.total,
    ADMIN: found.admins.pageInfo.total,
  };

  return found.users;
});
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

async function removeUnused() {
  const { deleteUnusedUsers: n } = await auth.request(DeleteUnusedUsersMutation);

  tell(t("user.unusedDeleted", { n }));
  await open();
}

watchDebounced(search, () => open(), { debounce: 250 });
watch([filter, sort], () => open());
onMounted(() => open());
useHead({ title: () => t("nav.users") });
</script>
