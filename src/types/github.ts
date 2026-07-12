type RepositoryPermission = "admin" | "maintain" | "write" | "triage" | "read" | "none" | string;

interface GitHubRepository {
  name: string;
  full_name: string;
  owner: {
    login: string;
  };
}

interface GitHubCollaboratorPermissions {
  admin?: boolean;
  maintain?: boolean;
  push?: boolean;
  triage?: boolean;
  pull?: boolean;
}

interface GitHubCollaborator {
  login: string | null;
  role_name?: string | null;
  permissions?: GitHubCollaboratorPermissions;
}

interface RepositoryAccess {
  name: string;
  permission: RepositoryPermission;
}

interface UserAccess {
  username: string;
  repositories: RepositoryAccess[];
}

interface AccessReport {
  organization: string;
  generatedAt: string;
  users: UserAccess[];
}

export type {
  AccessReport,
  GitHubCollaborator,
  GitHubCollaboratorPermissions,
  GitHubRepository,
  RepositoryAccess,
  RepositoryPermission,
  UserAccess,
};
