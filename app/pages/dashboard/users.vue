<template>
  <h1 class="text-xl font-semibold">{{ $t("nav.users") }}</h1>
  <UIInput
    v-model="search"
    type="search"
    class="max-w-sm"
    :placeholder="$t('user.search')"
    :aria-label="$t('user.search')"
  />
  <ul class="flex flex-col" :aria-busy="pending">
    <li
      v-for="user in users"
      :key="user.id"
      class="flex flex-wrap items-center gap-x-3 gap-y-2 border-t py-3"
    >
      <UIAvatar class="size-9">
        <UIAvatarImage v-if="user.avatar" :src="imageUrl(user.avatar.url)" alt="" />
        <UIAvatarFallback>{{ initials(user.username) }}</UIAvatarFallback>
      </UIAvatar>
      <div class="min-w-0 grow basis-28 text-sm">
        <p class="font-semibold wrap-anywhere">
          {{ user.username }}
          <span v-if="user.kind !== 'USER'" class="font-normal text-muted-foreground">
            · {{ $t("user.admin") }}
          </span>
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
      <UIButton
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
          size="sm"
          variant="ghost"
          :aria-label="$t('user.deleteName', { name: user.username })"
        >
          {{ $t("common.remove") }}
        </UIButton>
      </ConfirmDialog>
    </li>
  </ul>
  <p v-if="!pending && users.length === 0" class="py-16 text-center text-sm">
    {{ $t("user.none") }}
  </p>
  <UIButton
    v-if="cursor"
    variant="outline"
    class="self-center"
    :disabled="pending"
    @click="load(cursor)"
  >
    {{ $t("project.more", { n: total - users.length }) }}
  </UIButton>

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
      <div class="flex justify-end gap-2">
        <UIButton variant="outline" @click="isEditing = false">
          {{ $t("common.cancel") }}
        </UIButton>
        <UIButton type="submit" :disabled="save.pending.value">
          {{ $t("common.save") }}
        </UIButton>
      </div>
    </form>
  </UIDialog>
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const { t, locale } = useI18n();
const auth = useAuth();
const { fail } = useNotice();

const search = ref("");
const users = shallowRef<ListedUser[]>([]);
const total = ref(0);
const cursor = ref<string | null>(null);
const pending = ref(true);
const isEditing = ref(false);
const name = ref("");
let editing = "";
let latest = 0;

/** Load the first page, or the one after `after` */
async function load(after?: string) {
  const current = ++latest;

  pending.value = true;

  try {
    const { users: page } = await auth.request(UsersQuery, {
      search: search.value,
      cursor: after,
    });

    // Typing on makes older answers useless
    if (current === latest) {
      users.value = after ? [...users.value, ...page.nodes] : page.nodes;
      total.value = page.pageInfo.total;
      cursor.value = page.pageInfo.nextCursor;
    }
  } catch (error) {
    fail(error);
  } finally {
    if (current === latest) {
      pending.value = false;
    }
  }
}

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
  users.value = users.value.filter((user) => user.id !== id);
  total.value -= 1;
}

watchDebounced(search, () => load(), { debounce: 250 });
onMounted(() => load());
useHead({ title: () => t("nav.users") });
</script>
