<template>
  <UIPanel :title="$t('member.header')" flush>
    <template #actions>
      <MemberDialog
        v-if="servers.isAtLeast(server.id, 'ADMIN')"
        :server
        :privileges="grantable"
        @saved="$emit('change')"
      >
        <UIButton size="sm" variant="outline" icon="user-plus">
          {{ $t("member.add") }}
        </UIButton>
      </MemberDialog>
    </template>
    <ul class="divide-y">
      <li
        v-for="member in members"
        :key="member.user.id"
        class="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-5"
      >
        <NameAvatar :name="member.user.username" :image="member.user.avatar" />
        <div class="min-w-0 grow basis-24 text-sm">
          <p class="font-semibold wrap-anywhere">{{ member.user.username }}</p>
          <p class="text-xs text-muted-foreground">
            {{ $t(`member.privileges.${member.privilege}`) }}
            <template v-if="member.privilege === 'PROJECT_MANAGER'">
              · {{ $t("member.projectCount", { n: member.extras.length }) }}
            </template>
          </p>
        </div>
        <div v-if="canChange(member)" class="ms-auto flex gap-1">
          <MemberDialog
            :server
            :member
            :privileges="grantable.length ? grantable : [member.privilege]"
            @saved="$emit('change')"
          >
            <UIButton
              icon="pencil"
              size="sm"
              variant="outline"
              :aria-label="$t('member.editName', { name: member.user.username })"
            >
              {{ $t("common.edit") }}
            </UIButton>
          </MemberDialog>
          <ConfirmDialog
            :title="$t('member.removeTitle', { name: member.user.username })"
            :text="$t('member.removeText')"
            :action="$t('member.remove')"
            :run="() => remove(member.user.id)"
          >
            <UIButton
              icon="user-minus"
              size="sm"
              variant="ghost"
              :aria-label="$t('member.removeName', { name: member.user.username })"
            >
              {{ $t("member.remove") }}
            </UIButton>
          </ConfirmDialog>
        </div>
        <ConfirmDialog
          v-else-if="member.user.id === auth.user?.id && member.privilege !== 'OWNER'"
          :title="$t('member.leaveTitle', { name: server.name })"
          :text="$t('member.leaveText')"
          :action="$t('member.leave')"
          :run="() => remove(member.user.id)"
        >
          <UIButton icon="log-out" size="sm" variant="ghost">{{
            $t("member.leave")
          }}</UIButton>
        </ConfirmDialog>
      </li>
    </ul>
  </UIPanel>
</template>

<script setup lang="ts">
const { server } = defineProps<{ server: ServerDetail }>();
const emit = defineEmits<{ change: [] }>();

const auth = useAuth();
const servers = useServers();

const rank = (privilege: Privilege) => PRIVILEGES.indexOf(privilege);
const members = computed(() =>
  server.owners.toSorted((a, b) => rank(b.privilege) - rank(a.privilege)),
);
const isOwner = computed(() => servers.isAtLeast(server.id, "OWNER"));
// Everything below the own privilege, and the owner can pass that on
const grantable = computed<Privilege[]>(() =>
  isOwner.value ? PRIVILEGES : ["PROJECT_MANAGER", "MANAGER"],
);

function canChange(member: ServerMember) {
  return (
    member.privilege !== "OWNER" &&
    member.user.id !== auth.user?.id &&
    (isOwner.value ||
      (servers.isAtLeast(server.id, "ADMIN") && member.privilege !== "ADMIN"))
  );
}

async function remove(userId: string) {
  await auth.request(RemoveMemberMutation, { id: server.id, userId });

  if (userId === auth.user?.id && auth.user.kind === "USER") {
    servers.activeId = "";
    await servers.load();
    await navigateTo("/dashboard");
  } else {
    emit("change");
  }
}
</script>
