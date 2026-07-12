import dotenv from "dotenv";

dotenv.config();

interface EnvConfig {
  githubToken: string;
  organizationName: string;
  port: number;
}

const getRequiredEnv = (key: string): string => {
  const value = process.env[key]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }

  return value;
};

const parsePort = (value: string | undefined): number => {
  const port = Number(value ?? "3000");

  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  return port;
};

const env: EnvConfig = {
  githubToken: getRequiredEnv("GITHUB_TOKEN"),
  organizationName: getRequiredEnv("ORG_NAME"),
  port: parsePort(process.env.PORT),
};

export { env };
