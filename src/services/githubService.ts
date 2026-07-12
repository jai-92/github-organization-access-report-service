import { githubClient, type GitHubClient } from "../clients/githubClient";
import { env } from "../config/env";
import type {
  AccessReport,
  GitHubCollaborator,
  GitHubCollaboratorPermissions,
  GitHubRepository,
  RepositoryPermission,
  UserAccess,
} from "../types/github";

interface RepositoryCollaborators {
  repository: GitHubRepository;
  collaborators: GitHubCollaborator[];
}

class GitHubService {
  constructor(
    private readonly client: GitHubClient,
    private readonly organizationName: string,
  ) {}

  async generateAccessReport(): Promise<AccessReport> {
    const repositories = await this.client.listOrganizationRepositories(this.organizationName);
    const repositoryCollaborators = await Promise.all(
      repositories.map((repository) => this.getRepositoryCollaborators(repository)),
    );

    return {
      organization: this.organizationName,
      generatedAt: new Date().toISOString(),
      users: this.aggregateByUser(repositoryCollaborators),
    };
  }

  private async getRepositoryCollaborators(
    repository: GitHubRepository,
  ): Promise<RepositoryCollaborators> {
    const collaborators = await this.client.listRepositoryCollaborators(
      repository.owner.login,
      repository.name,
    );

    return {
      repository,
      collaborators,
    };
  }

  private aggregateByUser(repositoryCollaborators: RepositoryCollaborators[]): UserAccess[] {
    const usersByUsername = new Map<string, UserAccess>();

    for (const { repository, collaborators } of repositoryCollaborators) {
      for (const collaborator of collaborators) {
        if (!collaborator.login) {
          continue;
        }

        const existingUser = usersByUsername.get(collaborator.login);
        const userAccess =
          existingUser ??
          this.createUserAccess(collaborator.login, usersByUsername);

        userAccess.repositories.push({
          name: repository.name,
          permission: this.resolvePermission(collaborator),
        });
      }
    }

    return Array.from(usersByUsername.values()).sort((firstUser, secondUser) =>
      firstUser.username.localeCompare(secondUser.username),
    );
  }

  private createUserAccess(username: string, usersByUsername: Map<string, UserAccess>): UserAccess {
    const userAccess: UserAccess = {
      username,
      repositories: [],
    };

    usersByUsername.set(username, userAccess);

    return userAccess;
  }

  private resolvePermission(collaborator: GitHubCollaborator): RepositoryPermission {
    if (collaborator.role_name) {
      return collaborator.role_name;
    }

    return this.resolvePermissionFromBooleans(collaborator.permissions);
  }

  private resolvePermissionFromBooleans(
    permissions: GitHubCollaboratorPermissions | undefined,
  ): RepositoryPermission {
    if (!permissions) {
      return "none";
    }

    if (permissions.admin) {
      return "admin";
    }

    if (permissions.maintain) {
      return "maintain";
    }

    if (permissions.push) {
      return "write";
    }

    if (permissions.triage) {
      return "triage";
    }

    if (permissions.pull) {
      return "read";
    }

    return "none";
  }
}

const githubService = new GitHubService(githubClient, env.organizationName);

export { GitHubService, githubService };
