import { Octokit } from "@octokit/rest";

import { env } from "../config/env";
import type { GitHubCollaborator, GitHubRepository } from "../types/github";

interface GitHubClient {
  listOrganizationRepositories(org: string): Promise<GitHubRepository[]>;
  listRepositoryCollaborators(owner: string, repo: string): Promise<GitHubCollaborator[]>;
}

class OctokitGitHubClient implements GitHubClient {
  private readonly octokit: Octokit;

  constructor(token: string) {
    this.octokit = new Octokit({
      auth: token,
      request: {
        headers: {
          "X-GitHub-Api-Version": "2022-11-28",
        },
      },
    });
  }

  async listOrganizationRepositories(org: string): Promise<GitHubRepository[]> {
    return this.octokit.paginate(this.octokit.rest.repos.listForOrg, {
      org,
      per_page: 100,
      type: "all",
      sort: "full_name",
      direction: "asc",
    }) as Promise<GitHubRepository[]>;
  }

  async listRepositoryCollaborators(owner: string, repo: string): Promise<GitHubCollaborator[]> {
    return this.octokit.paginate(this.octokit.rest.repos.listCollaborators, {
      owner,
      repo,
      per_page: 100,
      affiliation: "all",
    }) as Promise<GitHubCollaborator[]>;
  }
}

const githubClient = new OctokitGitHubClient(env.githubToken);

export { githubClient, OctokitGitHubClient };
export type { GitHubClient };
