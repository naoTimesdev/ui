<template>
  <template v-if="user">
    <h1 class="text-xl font-semibold">{{ $t("nav.account") }}</h1>

    <div class="grid items-start gap-6 lg:grid-cols-2">
      <div class="flex min-w-0 flex-col gap-6">
        <UIPanel>
          <form class="flex flex-col gap-4" @submit.prevent="profile.submit">
            <div class="flex items-start gap-4">
              <ImagePicker
                v-model="avatar"
                :label="$t('common.picture')"
                :current="avatarUrl(user.avatar)"
              />
              <UIField
                v-model="username"
                class="min-w-0 grow"
                :label="$t('account.username')"
                autocomplete="nickname"
                minlength="3"
                maxlength="128"
                required
              />
            </div>
            <FormError :text="profile.error.value" />
            <UIButton
              icon="check"
              type="submit"
              variant="outline"
              class="self-start"
              :disabled="profile.pending.value || (!avatar && username === user.username)"
            >
              {{ $t("common.save") }}
            </UIButton>
          </form>
        </UIPanel>

        <UIPanel :title="$t('account.login')">
          <p v-if="user.email && !user.emailVerified" class="text-sm">
            {{ $t("account.unverified") }}
            <button
              type="button"
              class="underline underline-offset-4"
              :disabled="verify.pending.value"
              @click="verify.submit"
            >
              {{ $t("account.sendVerification") }}
            </button>
          </p>
          <FormError :text="verify.error.value" />
          <form class="flex flex-col gap-4" @submit.prevent="changeLogin.submit">
            <UIField
              v-model="email"
              :label="$t('account.email')"
              type="email"
              autocomplete="username"
              maxlength="254"
              required
            />
            <UIField
              v-if="user.hasPassword"
              v-model="currentPassword"
              :label="$t('account.currentPassword')"
              type="password"
              autocomplete="current-password"
              required
            />
            <UIField
              v-model="password"
              :label="$t(user.hasPassword ? 'account.newPassword' : 'account.password')"
              :hint="$t('account.passwordHint')"
              type="password"
              autocomplete="new-password"
              minlength="10"
              maxlength="128"
              required
            />
            <FormError :text="changeLogin.error.value" />
            <UIButton
              icon="check"
              type="submit"
              variant="outline"
              class="self-start"
              :disabled="changeLogin.pending.value"
            >
              {{ $t("common.save") }}
            </UIButton>
          </form>
        </UIPanel>
      </div>
      <div class="flex min-w-0 flex-col gap-6">
        <UIPanel title="Discord">
          <div class="flex flex-wrap items-center gap-2 text-sm">
            <span class="me-auto">{{
              user.discord?.username ?? $t("discord.none")
            }}</span>
            <UIButton
              icon="link"
              v-if="!user.discord || user.discord.reconnect"
              variant="outline"
              size="sm"
              :disabled="connect.pending.value"
              @click="connect.submit"
            >
              {{ $t(user.discord ? "discord.reconnect" : "discord.connect") }}
            </UIButton>
            <UIButton
              icon="unlink"
              v-if="user.discord"
              variant="outline"
              size="sm"
              :disabled="disconnect.pending.value"
              @click="disconnect.submit"
            >
              {{ $t("discord.disconnect") }}
            </UIButton>
          </div>
          <FormError :text="connect.error.value ?? disconnect.error.value" />
        </UIPanel>

        <UIPanel v-if="hasPasskeys" :title="$t('passkey.header')">
          <ul v-if="user.passkeys?.length" class="flex flex-col gap-2 text-sm">
            <li
              v-for="item in user.passkeys"
              :key="item.id"
              class="flex items-center justify-between gap-2"
            >
              <span class="wrap-anywhere">
                {{ item.name }}
                <span class="block text-xs text-muted-foreground">
                  {{
                    $t("passkey.added", {
                      date: new Date(item.created).toLocaleDateString(locale),
                    })
                  }}
                </span>
              </span>
              <UIButton
                icon="trash-2"
                variant="outline"
                size="sm"
                :aria-label="$t('passkey.removeName', { name: item.name })"
                @click="remove(item.id)"
              >
                {{ $t("common.remove") }}
              </UIButton>
            </li>
          </ul>
          <form class="flex flex-col gap-4" @submit.prevent="passkey.submit">
            <UIField
              v-model="passkeyName"
              :label="$t('passkey.name')"
              maxlength="64"
              required
            />
            <UIField
              v-if="user.hasPassword"
              v-model="passkeyPassword"
              :label="$t('account.currentPassword')"
              type="password"
              autocomplete="current-password"
              required
            />
            <FormError :text="passkey.error.value" />
            <UIButton
              icon="fingerprint"
              type="submit"
              variant="outline"
              class="self-start"
              :disabled="passkey.pending.value"
            >
              {{ $t("passkey.add") }}
            </UIButton>
          </form>
        </UIPanel>

        <ApiKeys />

        <label
          class="flex items-center justify-between rounded-lg border bg-card px-4 py-3 text-sm sm:px-5"
        >
          <span class="font-semibold">{{ $t("common.language") }}</span>
          <LangSelect />
        </label>

        <ConfirmDialog
          :title="$t('user.deleteOwnTitle')"
          :text="$t('user.deleteOwnText')"
          :typed="user.username"
          :action="$t('user.delete')"
          :run="deleteAccount"
        >
          <UIButton variant="danger" class="self-start" icon="trash-2">
            {{ $t("user.delete") }}
          </UIButton>
          <template v-if="user.hasPassword" #fields>
            <UIField
              v-model="deletePassword"
              :label="$t('account.currentPassword')"
              type="password"
              autocomplete="current-password"
              required
            />
          </template>
        </ConfirmDialog>
      </div>
    </div>
  </template>
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const { t, locale } = useI18n();
const auth = useAuth();
const { tell, fail } = useNotice();
const user = computed(() => auth.user);
const hasPasskeys = supportsPasskeys();

const username = ref(auth.user?.username ?? "");
const avatar = shallowRef<File>();
const email = ref(auth.user?.email ?? "");
const password = ref("");
const currentPassword = ref("");
const passkeyName = ref("");
const passkeyPassword = ref("");
const deletePassword = ref("");

async function reload() {
  auth.user = (await auth.request(CurrentQuery)).current.user;
}

const profile = useSubmit(async () => {
  auth.user = (
    await auth.request(UpdateProfileMutation, {
      username: username.value,
      avatar: avatar.value,
    })
  ).user;
  avatar.value = undefined;
  tell(t("common.saved"));
});

const verify = useSubmit(async () => {
  await auth.request(RequestVerificationMutation);
  tell(t("account.verificationSent"));
});

const changeLogin = useSubmit(async () => {
  const { session } = await auth.request(SetPasswordMutation, {
    password: password.value,
    email: email.value,
    current: currentPassword.value || null,
  });

  // Every other session has ended, this is the new one
  auth.start(session);
  password.value = "";
  currentPassword.value = "";
  tell(t("common.saved"));
});

const connect = useDiscordConnect();
const disconnect = useSubmit(async () => {
  auth.user = (await auth.request(DisconnectDiscordMutation)).user;
});

const passkey = useSubmit(async () => {
  const { challenge } = await auth.request(StartPasskeyMutation, {
    password: passkeyPassword.value || null,
  });
  const credential = await createPasskey(challenge.options);

  if (credential) {
    await auth.request(FinishPasskeyMutation, {
      token: challenge.token,
      credential,
      name: passkeyName.value,
    });
    passkeyName.value = "";
    passkeyPassword.value = "";
    await reload();
  }
});

async function remove(id: string) {
  try {
    await auth.request(RemovePasskeyMutation, { id });
    await reload();
  } catch (error) {
    fail(error);
  }
}

async function deleteAccount() {
  await auth.request(DeleteUserMutation, { password: deletePassword.value || null });
  auth.leave();
}

useHead({ title: () => t("nav.account") });
</script>
