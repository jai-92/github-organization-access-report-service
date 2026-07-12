# GitHub Organization Access Report Service

Production-quality Node.js, TypeScript, and Express.js backend for generating a GitHub organization repository access report.

The service connects to GitHub through Octokit and returns an aggregated report showing which users have access to which repositories in a GitHub organization. The primary endpoint returns JSON, and a bonus endpoint exports the same report as an Excel spreadsheet.

## Project Overview

GitHub exposes repository collaborators by repository. This service transforms that repository-centric data into a user-centric access report:

```text
Repository -> Collaborators
```

becomes:

```text
User -> Repositories
```

Example output:

```json
{
  "organization": "demo-org",
  "generatedAt": "2026-07-13T10:00:00.000Z",
  "users": [
    {
      "username": "alice",
      "repositories": [
        {
          "name": "frontend",
          "permission": "admin"
        },
        {
          "name": "backend",
          "permission": "write"
        }
      ]
    }
  ]
}
```

## Architecture

The project follows a clean layered architecture:

```text
Routes
  -> Controllers
    -> Services
      -> GitHub Client
        -> GitHub REST API
```

Responsibilities are intentionally separated:

- Routes define HTTP endpoints.
- Controllers handle request and response flow only.
- Services contain business logic and aggregation.
- The GitHub client owns Octokit communication.
- Middleware centralizes error responses.
- Config validates environment variables at startup.

## Folder Structure

```text
src/
  controllers/
    accessController.ts
  services/
    githubService.ts
    excelService.ts
  clients/
    githubClient.ts
  routes/
    accessRoutes.ts
  middlewares/
    errorHandler.ts
  config/
    env.ts
  types/
    github.ts
  utils/
  app.ts
  server.ts
README.md
.env.example
package.json
tsconfig.json
```

## Installation

```bash
npm install
```

## Running the Project

Create a `.env` file from the example:

```bash
cp .env.example .env
```

Update `.env` with your GitHub token and organization name:

```env
GITHUB_TOKEN=ghp_your_personal_access_token
ORG_NAME=your-github-organization
PORT=3000
```

Run in development mode:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Start the compiled server:

```bash
npm start
```

Run TypeScript validation:

```bash
npm run typecheck
```

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `GITHUB_TOKEN` | Yes | GitHub Personal Access Token used by Octokit. |
| `ORG_NAME` | Yes | GitHub organization name to report on. |
| `PORT` | No | HTTP server port. Defaults to `3000`. |

## Authentication

The service authenticates to GitHub using a Personal Access Token stored in `.env`.

For private repositories and organization access, use a token that can read organization repository metadata and collaborators. The exact permission model depends on whether you use a classic PAT, fine-grained PAT, or GitHub App token.

The backend endpoints intentionally do not implement application-level authentication because the assignment only requires GitHub authentication.

This service is intended for internal administrative use. In production, protect these endpoints using GitHub OAuth, JWT, or Enterprise SSO, and restrict access to organization administrators.

## API Endpoints

### GET `/health`

Returns a simple health check.

Response:

```json
{
  "status": "ok"
}
```

### GET `/access-report`

Returns the complete GitHub organization access report in JSON.

Sample request:

```bash
curl http://localhost:3000/access-report
```

Sample response:

```json
{
  "organization": "demo-org",
  "generatedAt": "2026-07-13T10:00:00.000Z",
  "users": [
    {
      "username": "alice",
      "repositories": [
        {
          "name": "frontend",
          "permission": "admin"
        },
        {
          "name": "backend",
          "permission": "write"
        }
      ]
    },
    {
      "username": "bob",
      "repositories": [
        {
          "name": "frontend",
          "permission": "read"
        }
      ]
    }
  ]
}
```

### GET `/access-report.xlsx`

Downloads the same report as an Excel spreadsheet.

Sample request:

```bash
curl -L -o access-report.xlsx http://localhost:3000/access-report.xlsx
```

The spreadsheet contains:

```text
Username | Repository | Permission
```

Each row represents one user-to-repository access relationship.

## Excel Export

Excel export is implemented with ExcelJS.

The service:

- Creates the workbook dynamically.
- Uses the worksheet name `Access Report`.
- Adds a styled header row.
- Auto-sizes columns.
- Writes one row per user and repository relationship.
- Streams directly to the HTTP response.
- Does not create temporary files.
- Reuses the same aggregated report generated for the JSON endpoint.

## Error Handling

Errors are handled through centralized middleware and returned as JSON.

Examples:

```json
{
  "error": {
    "message": "Invalid GitHub token",
    "statusCode": 401
  }
}
```

Handled cases include:

- Invalid GitHub token: `401`
- GitHub organization or resource not found: `404`
- GitHub API rate limit exceeded: `429`
- GitHub API failures
- Network failures
- Unexpected exceptions: `500`

## Scalability

The implementation is designed for organizations with 100+ repositories and 1000+ users.

Key choices:

- Octokit pagination is used for complete repository and collaborator retrieval.
- Repositories are fetched once.
- Collaborators are fetched once per repository using `Promise.all()`.
- Permissions are read from the collaborator response using `role_name` when available.
- The service avoids an extra permission lookup per collaborator.
- A `Map` is used to aggregate access by username efficiently.
- Business logic avoids duplicate aggregation paths and unnecessary object copies.

## Design Decisions

### Use collaborator response permissions

The GitHub collaborators API returns collaborator permission data, including `role_name` and `permissions`. The service uses `role_name` first and falls back to the boolean `permissions` object.

This avoids the less efficient pattern of calling a separate permission endpoint for every user on every repository.

For example, with 100 repositories and 20 collaborators per repository:

```text
Efficient approach:
1 repository listing flow
+ 100 collaborator listing flows

Less efficient approach:
1 repository listing flow
+ 100 collaborator listing flows
+ 2000 individual permission lookup flows
```

The chosen approach satisfies the requirement to retrieve collaborators and permissions while reducing latency, GitHub API usage, and rate-limit risk.

### Keep GitHub communication isolated

All Octokit calls live in `clients/githubClient.ts`. This makes services easier to unit test because the GitHub client can be mocked through the `GitHubClient` interface.

### Keep controllers thin

Controllers only orchestrate service calls and HTTP responses. Aggregation and Excel generation live in services.

### Reuse report data for Excel

The Excel endpoint calls the same report generation flow as the JSON endpoint. This prevents duplicated business logic and ensures both endpoints represent the same data.

## Assumptions

- You own or administer the configured GitHub organization.
- The organization contains repositories with collaborators using different permission levels.
- The GitHub token has enough access to list organization repositories and repository collaborators.
- The assignment intentionally does not require authentication for the backend endpoints.
- The service is intended for internal administrative use.

## Future Improvements

- Add application-level authentication and authorization.
- Add configurable concurrency limits for very large organizations.
- Cache reports briefly to reduce repeated GitHub API calls.
- Add unit tests with mocked GitHub client responses.
- Add integration tests for API responses and Excel downloads.
- Add structured logging and request IDs.
- Add Dockerfile and deployment manifests.
