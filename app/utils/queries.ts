import type { ResultOf, VariablesOf } from "gql.tada";
// The server routes have no automatic imports from here
import { graphql } from "./gql";

export type { ResultOf, VariablesOf };

const CurrentUser = graphql(`
  fragment CurrentUser on UserGQL {
    id
    username
    kind
    email
    emailVerified
    hasPassword
    discord {
      id
      username
      reconnect
    }
    apiKey {
      id
      name
      created
      capabilities
    }
    passkeys {
      id
      name
      created
      lastUsed
    }
    avatar {
      url
    }
  }
`);
export type CurrentUser = ResultOf<typeof CurrentUser>;

const Session = graphql(
  `
    fragment Session on UserSessionGQL {
      user {
        ...CurrentUser
      }
    }
  `,
  [CurrentUser],
);
export type Session = ResultOf<typeof Session>;

// Accounts
export const PingQuery = graphql(`
  query Ping {
    __typename
  }
`);
export const CurrentQuery = graphql(
  `
    query Current {
      current {
        ...Session
      }
    }
  `,
  [Session],
);
export const LoginMutation = graphql(
  `
    mutation Login($email: String!, $password: String!) {
      session: loginWithPassword(email: $email, password: $password) {
        ...Session
      }
    }
  `,
  [Session],
);
/** The key for the captcha, if the API has one */
export const TurnstileQuery = graphql(`
  query Turnstile {
    turnstileSiteKey
  }
`);
export const RegisterMutation = graphql(
  `
    mutation Register($input: UserRegisterInputGQL!) {
      session: registerUser(input: $input) {
        ...Session
      }
    }
  `,
  [Session],
);
export const DiscordLoginMutation = graphql(
  `
    mutation DiscordLogin($code: String!, $state: String!) {
      session: auth(token: $code, state: $state) {
        ...Session
      }
    }
  `,
  [Session],
);
export const LogoutMutation = graphql(`
  mutation Logout {
    disconnect {
      success
    }
  }
`);
export const RequestResetMutation = graphql(`
  mutation RequestReset($email: String!, $captcha: String) {
    requestPasswordReset(email: $email, captcha: $captcha) {
      success
    }
  }
`);
export const ResetPasswordMutation = graphql(
  `
    mutation ResetPassword($token: String!, $password: String!) {
      session: resetPassword(token: $token, password: $password) {
        ...Session
      }
    }
  `,
  [Session],
);
export const VerifyEmailMutation = graphql(`
  mutation VerifyEmail($token: String!) {
    verifyEmail(token: $token) {
      success
    }
  }
`);
export const RequestVerificationMutation = graphql(`
  mutation RequestVerification {
    requestEmailVerification {
      success
    }
  }
`);
export const SetPasswordMutation = graphql(
  `
    mutation SetPassword($password: String!, $email: String, $current: String) {
      session: setPassword(
        password: $password
        email: $email
        currentPassword: $current
      ) {
        ...Session
      }
    }
  `,
  [Session],
);
export const UpdateProfileMutation = graphql(
  `
    mutation UpdateProfile($username: String!, $avatar: Upload) {
      user: updateUser(input: { username: $username, avatar: $avatar }) {
        ...CurrentUser
      }
    }
  `,
  [CurrentUser],
);
export const CreateApiKeyMutation = graphql(`
  mutation CreateApiKey($name: String!, $capabilities: [APIKeyCapabilityGQL!]!) {
    createAPIKey(name: $name, input: $capabilities) {
      apiKey
    }
  }
`);
export const DeleteApiKeyMutation = graphql(`
  mutation DeleteApiKey($id: UlidGQL!) {
    deleteAPIKey(id: $id) {
      success
    }
  }
`);
export const DiscordConnectUrlMutation = graphql(`
  mutation DiscordConnectUrl {
    discordConnectUrl
  }
`);
export const ConnectDiscordMutation = graphql(
  `
    mutation ConnectDiscord($code: String!, $state: String!) {
      connectDiscord(token: $code, state: $state) {
        user {
          ...CurrentUser
        }
        merge {
          token
          user {
            username
            servers(perPage: 20) {
              nodes {
                id
                name
              }
            }
          }
        }
      }
    }
  `,
  [CurrentUser],
);
export type AccountMerge = NonNullable<
  ResultOf<typeof ConnectDiscordMutation>["connectDiscord"]["merge"]
>;
export const ConfirmMergeMutation = graphql(
  `
    mutation ConfirmMerge($token: String!) {
      user: confirmAccountMerge(token: $token) {
        ...CurrentUser
      }
    }
  `,
  [CurrentUser],
);
export const DisconnectDiscordMutation = graphql(
  `
    mutation DisconnectDiscord {
      user: disconnectDiscord {
        ...CurrentUser
      }
    }
  `,
  [CurrentUser],
);
export const StartPasskeySignupMutation = graphql(`
  mutation StartPasskeySignup($input: PasskeySignupInputGQL!) {
    challenge: startPasskeySignup(input: $input) {
      token
      options
    }
  }
`);
export const FinishPasskeySignupMutation = graphql(
  `
    mutation FinishPasskeySignup($token: String!, $credential: JSON!, $name: String!) {
      session: finishPasskeySignup(token: $token, credential: $credential, name: $name) {
        ...Session
      }
    }
  `,
  [Session],
);
export const StartPasskeyLoginMutation = graphql(`
  mutation StartPasskeyLogin {
    challenge: startPasskeyLogin {
      token
      options
    }
  }
`);
export const PasskeyLoginMutation = graphql(
  `
    mutation PasskeyLogin($token: String!, $credential: JSON!) {
      session: loginWithPasskey(token: $token, credential: $credential) {
        ...Session
      }
    }
  `,
  [Session],
);
export const StartPasskeyMutation = graphql(`
  mutation StartPasskey($password: String) {
    challenge: startPasskeyRegistration(currentPassword: $password) {
      token
      options
    }
  }
`);
export const FinishPasskeyMutation = graphql(`
  mutation FinishPasskey($token: String!, $credential: JSON!, $name: String!) {
    finishPasskeyRegistration(token: $token, credential: $credential, name: $name) {
      id
    }
  }
`);
export const RemovePasskeyMutation = graphql(`
  mutation RemovePasskey($id: UlidGQL!) {
    removePasskey(id: $id) {
      success
    }
  }
`);

// Servers
const UserServer = graphql(`
  fragment UserServer on ServerGQL @_unmask {
    id
    name
    avatar {
      url
    }
    integrations {
      kind
    }
    owners {
      privilege
      extras
      user {
        id
      }
    }
  }
`);
export type UserServer = ResultOf<typeof UserServer>;
export const ServersQuery = graphql(
  `
    query Servers($active: [UlidGQL!]!) {
      servers(perPage: 100, sort: NAME_ASC) {
        nodes {
          ...UserServer
        }
      }
      active: servers(ids: $active) {
        nodes {
          ...UserServer
        }
      }
    }
  `,
  [UserServer],
);
export type Privilege = UserServer["owners"][number]["privilege"];
export const DiscordGuildsQuery = graphql(`
  query DiscordGuilds {
    discordGuilds {
      id
      name
      icon
      registered
    }
  }
`);
export type DiscordGuild = ResultOf<typeof DiscordGuildsQuery>["discordGuilds"][number];
export const CreateServerMutation = graphql(`
  mutation CreateServer($input: ServerCreateInputGQL!) {
    createServer(input: $input) {
      id
    }
  }
`);

const Member = graphql(`
  fragment Member on ServerUserGQL {
    privilege
    extras
    user {
      id
      username
      avatar {
        url
      }
    }
  }
`);
export type ServerMember = ResultOf<typeof Member>;
const ServerDetail = graphql(
  `
    fragment ServerDetail on ServerGQL {
      id
      name
      avatar {
        url
      }
      owners {
        ...Member
      }
      integrations {
        id
        kind
      }
    }
  `,
  [Member],
);
export type ServerDetail = ResultOf<typeof ServerDetail> & { people?: Person[] };
export const ChannelsQuery = graphql(`
  query Channels($id: UlidGQL!) {
    servers(ids: [$id]) {
      nodes {
        discordChannels {
          id
          name
          category
        }
      }
    }
  }
`);
export type DiscordChannel = NonNullable<
  ResultOf<typeof ChannelsQuery>["servers"]["nodes"][number]["discordChannels"]
>[number];
export const DiscordMembersQuery = graphql(`
  query DiscordMembers($id: UlidGQL!, $search: String!) {
    servers(ids: [$id]) {
      nodes {
        discordMembers(search: $search) {
          id
          username
          nickname
          avatar
        }
      }
    }
  }
`);
export type DiscordPerson = NonNullable<
  ResultOf<typeof DiscordMembersQuery>["servers"]["nodes"][number]["discordMembers"]
>[number];
const Person = graphql(`
  fragment Person on UserGQL {
    id
    username
  }
`);
export type Person = ResultOf<typeof Person>;
export const PeopleQuery = graphql(
  `
    query People($id: UlidGQL!) {
      servers(ids: [$id]) {
        nodes {
          people {
            ...Person
          }
        }
      }
    }
  `,
  [Person],
);
export const EnsurePersonMutation = graphql(`
  mutation EnsurePerson($discordId: String!, $name: String!, $serverId: UlidGQL!) {
    ensureDiscordUser(id: $discordId, username: $name, serverId: $serverId) {
      id
      username
    }
  }
`);
export const SetMemberMutation = graphql(`
  mutation SetMember(
    $id: UlidGQL!
    $userId: UlidGQL!
    $privilege: UserPrivilegeGQL!
    $projectIds: [UlidGQL!]!
  ) {
    setServerMember(
      id: $id
      userId: $userId
      privilege: $privilege
      projectIds: $projectIds
    ) {
      id
    }
  }
`);
export const RemoveMemberMutation = graphql(`
  mutation RemoveMember($id: UlidGQL!, $userId: UlidGQL!) {
    removeServerMember(id: $id, userId: $userId) {
      id
    }
  }
`);
export const ServerQuery = graphql(
  `
    query Server($id: UlidGQL!) {
      servers(ids: [$id]) {
        nodes {
          ...ServerDetail
        }
      }
    }
  `,
  [ServerDetail],
);
export const UpdateServerMutation = graphql(
  `
    mutation UpdateServer($id: UlidGQL!, $input: ServerUpdateInputGQL!) {
      updateServer(id: $id, input: $input) {
        ...ServerDetail
      }
    }
  `,
  [ServerDetail],
);
export const StatsQuery = graphql(`
  query Stats($id: UlidGQL!) {
    stats(id: $id) {
      projects {
        total
        finished
      }
    }
  }
`);
export const ProjectStatsQuery = graphql(`
  query ProjectStats($serverIds: [UlidGQL!]) {
    projectStats(serverIds: $serverIds) {
      total
      finished
      ongoing
      releasedItems
      waitingItems
    }
  }
`);
export const DeleteServerMutation = graphql(`
  mutation DeleteServer($id: UlidGQL!) {
    deleteServer(id: $id) {
      success
    }
  }
`);

// RSS feeds
const Feed = graphql(`
  fragment Feed on RssfeedGQL @_unmask {
    id
    url
    enabled
    integrations {
      id
      kind
    }
    display {
      message
      embed {
        title
        description
        url
        image
        thumbnail
        author
        authorImage
        footer
        footerImage
        color
        timestamped
      }
    }
  }
`);
export type Feed = ResultOf<typeof Feed>;
export const FeedsQuery = graphql(
  `
    query Feeds($id: UlidGQL!) {
      servers(ids: [$id]) {
        nodes {
          integrations {
            id
            kind
          }
          premiums(activeOnly: true) {
            endsAt
          }
          rssFeeds {
            ...Feed
          }
        }
      }
    }
  `,
  [Feed],
);
export const CreateFeedMutation = graphql(
  `
    mutation CreateFeed($input: RSSFeedCreateInputGQL!) {
      createRssFeed(input: $input) {
        ...Feed
      }
    }
  `,
  [Feed],
);
export const UpdateFeedMutation = graphql(
  `
    mutation UpdateFeed($id: UlidGQL!, $input: RSSFeedUpdateInputGQL!) {
      updateRssFeed(id: $id, input: $input) {
        ...Feed
      }
    }
  `,
  [Feed],
);
export const DeleteFeedMutation = graphql(`
  mutation DeleteFeed($id: UlidGQL!) {
    deleteRssFeed(id: $id) {
      success
    }
  }
`);
export const PreviewUrlMutation = graphql(`
  mutation PreviewUrl($server: UlidGQL!, $url: String!) {
    previewRssUrl(server: $server, url: $url) {
      message {
        markdown
      }
    }
  }
`);
export const FeedFieldsMutation = graphql(`
  mutation FeedFields($id: UlidGQL!) {
    previewRssFeed(id: $id) {
      fields {
        key
        value
      }
    }
  }
`);

export const ServerStatusQuery = graphql(`
  query ServerStatus {
    serverInfo {
      version
      commit
      startedAt
    }
    predictorInfo {
      loaded
      sampleCount
      projectCount
    }
    projectStats {
      total
      finished
      ongoing
      releasedItems
      waitingItems
    }
    servers(perPage: 2) {
      pageInfo {
        total
      }
    }
    users(perPage: 2) {
      pageInfo {
        total
      }
    }
  }
`);
export type ServerStatus = ResultOf<typeof ServerStatusQuery>;

// Pictures that are missing, a few for each request. Only for admins
export const RefreshCoversMutation = graphql(`
  mutation RefreshCovers($cursor: UlidGQL) {
    refreshCovers(cursor: $cursor) {
      checked
      updated
      nextCursor
      failed {
        id
        name
        reason
      }
    }
  }
`);
export const RefreshServerAvatarsMutation = graphql(`
  mutation RefreshServerAvatars($cursor: UlidGQL) {
    refreshServerAvatars(cursor: $cursor) {
      checked
      updated
      nextCursor
      failed {
        id
        name
        reason
      }
    }
  }
`);
export const RefreshUserAvatarsMutation = graphql(`
  mutation RefreshUserAvatars($cursor: UlidGQL) {
    refreshUserAvatars(cursor: $cursor) {
      checked
      updated
      nextCursor
      failed {
        id
        name
        reason
      }
    }
  }
`);
export type ImageRefresh = ResultOf<typeof RefreshCoversMutation>["refreshCovers"];

export const RoleDurationQuery = graphql(`
  query RoleDuration($id: UlidGQL!, $role: String!) {
    projects(ids: [$id]) {
      nodes {
        estimatedRoleDuration(role: $role) {
          p50Hours
          p80Hours
          source
        }
      }
    }
  }
`);
export type RoleDurationEstimate = NonNullable<
  ResultOf<typeof RoleDurationQuery>["projects"]["nodes"][number]["estimatedRoleDuration"]
>;

// All servers, only for admins
export const ListServersQuery = graphql(`
  query ListServers($search: String, $cursor: UlidGQL) {
    servers(search: $search, cursor: $cursor, perPage: 10, sort: NAME_ASC) {
      nodes {
        id
        name
        avatar {
          url
        }
        projects(perPage: 2) {
          pageInfo {
            total
          }
        }
        premiums(activeOnly: true) {
          id
          endsAt
        }
      }
      pageInfo {
        total
        perPage
        nextCursor
      }
    }
  }
`);
export type ListedServer = ResultOf<typeof ListServersQuery>["servers"]["nodes"][number];
export const AddPremiumMutation = graphql(`
  mutation AddPremium($id: UlidGQL!, $seconds: Int!) {
    addServerPremium(id: $id, seconds: $seconds) {
      id
      endsAt
    }
  }
`);
export const EndPremiumMutation = graphql(`
  mutation EndPremium($id: UlidGQL!) {
    deleteServerPremium(id: $id) {
      success
    }
  }
`);

// Users, only for admins
const ListedUser = graphql(`
  fragment ListedUser on UserGQL {
    id
    username
    kind
    registered
    created
    lastActive
    hasPassword
    passkeys {
      id
    }
    work {
      servers
      projects
    }
    discord {
      id
    }
    avatar {
      url
    }
  }
`);
export type ListedUser = ResultOf<typeof ListedUser>;
export type UserSort = "NAME_ASC" | "CREATED_AT_DESC";
export const UsersQuery = graphql(
  `
    query Users(
      $search: String
      $registered: Boolean
      $admin: Boolean
      $unused: Boolean
      $sort: SortOrderGQL
      $cursor: UlidGQL
    ) {
      all: users(search: $search, perPage: 2) {
        pageInfo {
          total
        }
      }
      registered: users(search: $search, registered: true, perPage: 2) {
        pageInfo {
          total
        }
      }
      admins: users(search: $search, admin: true, perPage: 2) {
        pageInfo {
          total
        }
      }
      unused: users(search: $search, unused: true, perPage: 2) {
        pageInfo {
          total
        }
      }
      users(
        search: $search
        registered: $registered
        admin: $admin
        unused: $unused
        cursor: $cursor
        perPage: 10
        sort: $sort
      ) {
        nodes {
          ...ListedUser
        }
        pageInfo {
          total
          perPage
          nextCursor
        }
      }
    }
  `,
  [ListedUser],
);
export const UserQuery = graphql(
  `
    query User($id: UlidGQL!) {
      users(ids: [$id]) {
        nodes {
          ...ListedUser
        }
      }
      servers(member: $id, perPage: 100, sort: NAME_ASC) {
        nodes {
          id
          name
          avatar {
            url
          }
          owners {
            privilege
            user {
              id
            }
          }
        }
      }
      projects(staff: $id, perPage: 100, sort: UPDATED_AT_DESC) {
        nodes {
          id
          title
          assignees {
            role {
              key
            }
            user {
              id
            }
          }
        }
      }
    }
  `,
  [ListedUser],
);
export const DeleteUnusedUsersMutation = graphql(`
  mutation DeleteUnusedUsers {
    deleteUnusedUsers
  }
`);
export const RenameOtherUserMutation = graphql(`
  mutation RenameOtherUser($id: UlidGQL!, $username: String!) {
    updateUser(id: $id, input: { username: $username }) {
      username
    }
  }
`);
export const DeleteUserMutation = graphql(`
  mutation DeleteUser($id: UlidGQL, $password: String) {
    deleteUser(id: $id, currentPassword: $password) {
      success
    }
  }
`);

// The event log. All of it is only for admins, and the one of a server for its own
const EventPage = graphql(`
  fragment EventPage on EventLogPaginatedGQL {
    nodes {
      id
      kind
      timestamp
      actor
      byOutsider
      orchestrated
      actorUser {
        username
      }
      user {
        username
      }
      people {
        id
        username
      }
      partners
      project {
        id
        title
      }
      server {
        id
        name
      }
      data
    }
    pageInfo {
      total
      perPage
      nextCursor
    }
  }
`);
export type LoggedEvent = ResultOf<typeof EventPage>["nodes"][number];
export type EventKind = LoggedEvent["kind"];
export const EventLogQuery = graphql(
  `
    query EventLog($user: UlidGQL, $kind: EventKindGQL, $cursor: UlidGQL) {
      events {
        log(user: $user, kind: $kind, cursor: $cursor, perPage: 10) {
          ...EventPage
        }
      }
    }
  `,
  [EventPage],
);
export const ServerEventsQuery = graphql(
  `
    query ServerEvents($id: UlidGQL!, $kind: EventKindGQL, $cursor: UlidGQL) {
      serverEvents(id: $id, kind: $kind, cursor: $cursor, perPage: 10) {
        ...EventPage
      }
    }
  `,
  [EventPage],
);
export const EVENT_KINDS: EventKind[] = [
  "USER_CREATED",
  "USER_UPDATED",
  "USER_DELETED",
  "USER_MERGED",
  "USER_SECURITY_CHANGED",
  "SERVER_CREATED",
  "SERVER_UPDATED",
  "SERVER_DELETED",
  "SERVER_PREMIUM_CHANGED",
  "PROJECT_CREATED",
  "PROJECT_CHANGED",
  "PROJECT_DELETED",
  "FEED_CREATED",
  "FEED_UPDATED",
  "FEED_DELETED",
  "COLLABORATION_CREATED",
  "COLLABORATION_ACCEPTED",
  "COLLABORATION_REJECTED",
  "COLLABORATION_RETRACTED",
  "COLLABORATION_DELETED",
  "NEWS_CREATED",
  "NEWS_UPDATED",
  "NEWS_DELETED",
];

// Projects
export const ProjectNamesQuery = graphql(`
  query ProjectNames($serverId: UlidGQL!, $cursor: UlidGQL) {
    projects(serverIds: [$serverId], cursor: $cursor, perPage: 100, sort: NAME_ASC) {
      nodes {
        id
        title
      }
      pageInfo {
        nextCursor
      }
    }
  }
`);
const Episode = graphql(`
  fragment Episode on ProjectProgressGQL {
    number
    title
    finished
    scheduledAt
    scheduledManually
    delayReason
    releaseUrl
    statuses {
      finished
      role {
        key
        name
      }
      substitute {
        id
        username
      }
    }
  }
`);
export type Episode = ResultOf<typeof Episode>;

const Project = graphql(`
  fragment Project on ProjectGQL {
    id
    title
    kind
    status
    count
    updated
    poster {
      image {
        url
      }
      color
    }
    creator {
      id
      name
    }
    assignees {
      role {
        key
        name
        translations {
          locale
          name
        }
      }
      user {
        id
        username
      }
    }
  }
`);
export type Project = ResultOf<typeof Project>;

const ProjectWithCurrent = graphql(
  `
    fragment ProjectWithCurrent on ProjectGQL {
      ...Project
      predictedRelease {
        p25
        p50
        p80
        source
      }
      progress(limitLatest: 1) {
        ...Episode
      }
      parts {
        ...Episode
      }
    }
  `,
  [Project, Episode],
);
export type ProjectWithCurrent = ResultOf<typeof ProjectWithCurrent>;
export type ProjectStatus = ProjectWithCurrent["status"];
export const PROJECT_STATUSES: ProjectStatus[] = ["ACTIVE", "PAUSED", "ARCHIVED"];

export const ProjectsQuery = graphql(
  `
    query Projects(
      $serverIds: [UlidGQL!]
      $search: String
      $status: ProjectStatusGQL
      $todo: ProjectTodoGQL
      $cursor: UlidGQL
    ) {
      projects(
        serverIds: $serverIds
        search: $search
        status: $status
        todo: $todo
        cursor: $cursor
        perPage: 20
        sort: UPDATED_AT_DESC
      ) {
        nodes {
          ...ProjectWithCurrent
        }
        pageInfo {
          total
          nextCursor
        }
      }
    }
  `,
  [ProjectWithCurrent],
);

const ProjectDetail = graphql(
  `
    fragment ProjectDetail on ProjectGQL {
      ...Project
      aliases
      predictedRelease {
        p25
        p50
        p80
        source
      }
      integrations {
        id
        kind
      }
      progress {
        ...Episode
      }
      collaboration {
        id
        servers {
          id
          name
        }
      }
    }
  `,
  [Project, Episode],
);
export type ProjectDetail = ResultOf<typeof ProjectDetail>;
export const ProjectQuery = graphql(
  `
    query Project($id: UlidGQL!) {
      projects(ids: [$id]) {
        nodes {
          ...ProjectDetail
        }
      }
    }
  `,
  [ProjectDetail],
);

export const UpdateProjectMutation = graphql(
  `
    mutation UpdateProject($id: UlidGQL!, $input: ProjectUpdateInputGQL!) {
      updateProject(id: $id, input: $input) {
        ...ProjectDetail
      }
    }
  `,
  [ProjectDetail],
);
export const AddNextEpisodesMutation = graphql(
  `
    mutation AddNextEpisodes($id: UlidGQL!, $total: Int!) {
      updated: updateProjectProgressAddAuto(id: $id, total: $total) {
        ...ProjectDetail
      }
    }
  `,
  [ProjectDetail],
);
export const AddEpisodesMutation = graphql(
  `
    mutation AddEpisodes($id: UlidGQL!, $items: [ProgressCreateInputGQL!]!) {
      updated: updateProjectProgressAdd(id: $id, items: $items) {
        ...ProjectDetail
      }
    }
  `,
  [ProjectDetail],
);
export const RemoveEpisodesMutation = graphql(
  `
    mutation RemoveEpisodes($id: UlidGQL!, $numbers: [Int!]!) {
      updated: updateProjectProgressRemove(id: $id, numbers: $numbers) {
        ...ProjectDetail
      }
    }
  `,
  [ProjectDetail],
);
export const DeleteProjectMutation = graphql(`
  mutation DeleteProject($id: UlidGQL!) {
    deleteProject(id: $id) {
      success
    }
  }
`);
export const CreateProjectMutation = graphql(`
  mutation CreateProject($server: UlidGQL!, $input: ProjectCreateInputGQL!) {
    createProject(id: $server, input: $input) {
      id
      integrations {
        kind
      }
    }
  }
`);

const Media = graphql(`
  fragment Media on ExternalSearch {
    id
    title
    titles {
      native
      romanized
    }
    synonyms
    source
    format
    totalCount
    image
    nsfw
    releaseDate {
      year
      month
      day
    }
  }
`);
export type FoundMedia = ResultOf<typeof Media>;
/** The projects that a server has already of these */
export const KnownProjectsQuery = graphql(`
  query KnownProjects($server: UlidGQL!, $integrations: [IntegrationFilterGQL!]!) {
    projects(serverIds: [$server], integrations: $integrations, perPage: 100) {
      nodes {
        id
        integrations {
          id
          kind
        }
      }
    }
  }
`);
/** What a new project starts with, and who can get a role in it */
export const NewStaffQuery = graphql(
  `
    query NewStaff($server: UlidGQL!, $locale: String!) {
      search {
        defaultRoles(locale: $locale) {
          kind
          roles {
            key
            name
            translations {
              locale
              name
            }
          }
        }
      }
      servers(ids: [$server]) {
        nodes {
          people {
            ...Person
          }
        }
      }
    }
  `,
  [Person],
);
export const SearchSourcesQuery = graphql(`
  query SearchSources {
    search {
      sources
    }
  }
`);
export const SearchMediaQuery = graphql(
  `
    query SearchMedia(
      $query: String!
      $anilist: Boolean!
      $tmdb: Boolean!
      $vndb: Boolean!
    ) {
      search {
        anilist(query: $query) @include(if: $anilist) {
          ...Media
        }
        tmdb(query: $query) @include(if: $tmdb) {
          ...Media
        }
        vndb(query: $query) @include(if: $vndb) {
          ...Media
        }
      }
    }
  `,
  [Media],
);

// The answer only has what changes, the list and the page of a project each need other episodes
export const UpdateProgressMutation = graphql(
  `
    mutation UpdateProgress($id: UlidGQL!, $progress: [ProjectProgressUpdateInputGQL!]!) {
      updateProject(id: $id, input: { progress: $progress }) {
        updated
        progress {
          ...Episode
        }
      }
    }
  `,
  [Episode],
);

/** Episodes of every project at once */
export const EpisodesQuery = graphql(
  `
    query Episodes(
      $serverIds: [UlidGQL!]
      $todo: ProjectTodoGQL
      $from: DateTimeGQL
      $until: DateTimeGQL
      $limit: Int
    ) {
      episodes(
        serverIds: $serverIds
        todo: $todo
        from: $from
        until: $until
        limit: $limit
      ) {
        total
        nodes {
          project {
            ...Project
          }
          progress {
            ...Episode
          }
        }
      }
    }
  `,
  [Project, Episode],
);
export type EpisodeItem = ResultOf<typeof EpisodesQuery>["episodes"]["nodes"][number];
export const HasCalendarQuery = graphql(`
  query HasCalendar {
    current {
      user {
        hasCalendar
      }
    }
  }
`);
export const CreateCalendarMutation = graphql(`
  mutation CreateCalendar {
    createCalendar
  }
`);
export const DeleteCalendarMutation = graphql(`
  mutation DeleteCalendar {
    deleteCalendar {
      success
    }
  }
`);

// Collaborations
export const InvitesQuery = graphql(`
  query Invites($ids: [UlidGQL!]!) {
    servers(ids: $ids, perPage: 100) {
      nodes {
        id
        collaborationInvites {
          id
          source {
            server {
              id
              name
            }
            project {
              id
              title
              poster {
                image {
                  url
                }
              }
            }
          }
          target {
            server {
              id
              name
            }
            project {
              title
            }
          }
        }
      }
    }
  }
`);
export type Invite = ResultOf<
  typeof InvitesQuery
>["servers"]["nodes"][number]["collaborationInvites"][number];
export const CollaborationsQuery = graphql(`
  query Collaborations($id: UlidGQL!) {
    servers(ids: [$id]) {
      nodes {
        collaboratingProjects {
          id
          title
          poster {
            image {
              url
            }
          }
          collaboration {
            servers {
              id
              name
            }
          }
        }
      }
    }
  }
`);
export type Collaboration = ResultOf<
  typeof CollaborationsQuery
>["servers"]["nodes"][number]["collaboratingProjects"][number];
export const SearchServersQuery = graphql(`
  query SearchServers($query: String!) {
    searchServers(query: $query) {
      id
      name
      avatar {
        url
      }
    }
  }
`);
export type ServerPreview = ResultOf<typeof SearchServersQuery>["searchServers"][number];
export const InviteMutation = graphql(`
  mutation Invite($input: CollaborationRequestInputGQL!) {
    collaborateProjects(input: $input) {
      id
    }
  }
`);
export const RetractInviteMutation = graphql(`
  mutation RetractInvite($id: UlidGQL!) {
    collaborateRetract(id: $id) {
      success
    }
  }
`);
export const AcceptInviteMutation = graphql(`
  mutation AcceptInvite($id: UlidGQL!) {
    collaborateAccept(id: $id) {
      id
    }
  }
`);
export const DenyInviteMutation = graphql(`
  mutation DenyInvite($id: UlidGQL!) {
    collaborateDeny(id: $id) {
      success
    }
  }
`);
export const LeaveCollabMutation = graphql(`
  mutation LeaveCollab($id: UlidGQL!, $project: UlidGQL!) {
    collaborateDelete(id: $id, target: $project) {
      success
    }
  }
`);

// Embed
export const EmbedServerQuery = graphql(`
  query EmbedServer($ids: [UlidGQL!], $integration: IntegrationFilterGQL) {
    servers(ids: $ids, integration: $integration) {
      nodes {
        id
        name
      }
    }
  }
`);
export const EmbedProjectsQuery = graphql(
  `
    query EmbedProjects($id: UlidGQL!) {
      projects(serverIds: [$id], unpaged: true, sort: UPDATED_AT_DESC) {
        nodes {
          id
          creator {
            id
          }
          title
          kind
          count
          startTime
          updated
          poster {
            image {
              url
            }
          }
          progress(limitLatest: 4, returnLast: false) {
            ...Episode
          }
          collaboration {
            servers {
              id
              name
            }
          }
        }
      }
    }
  `,
  [Episode],
);
export type EmbedProject = ResultOf<
  typeof EmbedProjectsQuery
>["projects"]["nodes"][number];
export const StatusQuery = graphql(`
  query Status($id: UlidGQL!) {
    projects(serverIds: [$id], unpaged: true) {
      nodes {
        id
        title
        startTime
        updated
        integrations {
          id
          kind
        }
        assignees {
          role {
            key
            name
          }
          user {
            username
          }
        }
        progress(limitLatest: 1, returnLast: false) {
          number
          scheduledAt
          statuses {
            finished
            role {
              key
              name
            }
            substitute {
              username
            }
          }
        }
      }
    }
  }
`);
export type StatusProject = ResultOf<typeof StatusQuery>["projects"]["nodes"][number];

const NewsTitle = graphql(`
  fragment NewsTitle on NewsGQL {
    id
    title
    publishedAt
  }
`);
export type NewsTitle = ResultOf<typeof NewsTitle>;
export const LatestNewsQuery = graphql(
  `
    query LatestNews {
      news(limit: 5) {
        ...NewsTitle
      }
    }
  `,
  [NewsTitle],
);
// With those that only admins can see yet
export const NewsQuery = graphql(
  `
    query News {
      news(limit: 100, upcoming: true) {
        ...NewsTitle
        body
        link
      }
    }
  `,
  [NewsTitle],
);
export type News = ResultOf<typeof NewsQuery>["news"][number];
export const CreateNewsMutation = graphql(`
  mutation CreateNews($input: NewsInputGQL!) {
    saved: createNews(input: $input) {
      id
    }
  }
`);
export const UpdateNewsMutation = graphql(`
  mutation UpdateNews($id: UlidGQL!, $input: NewsInputGQL!) {
    saved: updateNews(id: $id, input: $input) {
      id
    }
  }
`);
export const DeleteNewsMutation = graphql(`
  mutation DeleteNews($id: UlidGQL!) {
    deleteNews(id: $id) {
      success
    }
  }
`);
