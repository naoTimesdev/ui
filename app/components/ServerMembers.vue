<template>
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between gap-3">
      <h2 class="font-semibold">{{ $t("member.header") }}</h2>
      <MemberDialog
        v-if="servers.isAtLeast(server.id, 'ADMIN')"
        :server
        :privileges="grantable"
        @saved="$emit('change')"
      >
        <UIButton size="sm" variant="outline">{{ $t("member.add") }}</UIButton>
      </MemberDialog>
    </div>
    <ul class="flex flex-col">
      <li
        v-for="member in members"
        :key="member.user.id"
        class="flex flex-wrap items-center gap-x-3 gap-y-2 border-t py-3"
      >
        <UIAvatar class="size-9">
          <UIAvatarImage
            v-if="member.user.avatar"
            :src="imageUrl(member.user.avatar.url)"
            alt=""
          />
          <UIAvatarFallback>{{ initials(member.user.username) }}</UIAvatarFallback>
        </UIAvatar>
        <div class="min-w-0 grow basis-28 text-sm">
          <p class="font-semibold wrap-anywhere">{{ member.user.username }}</p>
          <p class="text-xs text-muted-foreground">
            {{ $t(`member.privileges.${member.privilege}`) }}
            <template v-if="member.privilege === 'PROJECT_MANAGER'">
              · {{ $t("member.projectCount", { n: member.extras.length }) }}
            </template>
          </p>
        </div>
        <template v-if="canChange(member)">
          <MemberDialog
            :server
            :member
            :privileges="grantable.length ? grantable : [member.privilege]"
            @saved="$emit('change')"
          >
            <UIButton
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
              size="sm"
              variant="ghost"
              :aria-label="$t('member.removeName', { name: member.user.username })"
            >
              {{ $t("member.remove") }}
            </UIButton>
          </ConfirmDialog>
        </template>
        <ConfirmDialog
          v-else-if="member.user.id === auth.user?.id && member.privilege !== 'OWNER'"
          :title="$t('member.leaveTitle', { name: server.name })"
          :text="$t('member.leaveText')"
          :action="$t('member.leave')"
          :run="() => remove(member.user.id)"
        >
          <UIButton size="sm" variant="ghost">{{ $t("member.leave") }}</UIButton>
        </ConfirmDialog>
      </li>
    </ul>
  </section>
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
