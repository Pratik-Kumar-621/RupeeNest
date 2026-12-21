import "dotenv/config";
import { ApolloServer, HeaderMap } from "@apollo/server";
import {
  createServer as createHttpServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { env } from "./config/env.js";
import { createContext } from "./graphql/context.js";
import { resolvers, typeDefs } from "./graphql/schema.js";
import { formatGraphQLError } from "./middleware/error.middleware.js";
import { db } from "./lib/prisma.js";
import { AppError } from "./utils/errors.js";
import { queryLimits } from "./utils/graphql-limits.js";

type RateWindow = { count: number; resetsAt: number };
const rateWindows = new Map<string, RateWindow>();
const apollo = new ApolloServer({
  typeDefs,
  resolvers,
  validationRules: [queryLimits],
  formatError: formatGraphQLError,
  includeStacktraceInErrorResponses: false,
  introspection: env.NODE_ENV !== "production",
});

function corsHeaders(
  request: IncomingMessage,
  response: ServerResponse,
): boolean {
  const origin = request.headers.origin;
  console.log("Allowed CORS origins:", env.CORS_ORIGINS);
  console.log("Incoming origin:", request.headers.origin);
  if (!origin) return true;
  if (!env.CORS_ORIGINS.includes(origin)) return false;
  response.setHeader("Access-Control-Allow-Origin", origin);
  response.setHeader("Vary", "Origin");
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  response.setHeader(
    "Access-Control-Allow-Headers",
    "Authorization, Content-Type, Apollo-Require-Preflight",
  );
  response.setHeader("Access-Control-Max-Age", "600");
  return true;
}

function checkRateLimit(request: IncomingMessage): boolean {
  const key = request.socket.remoteAddress ?? "unknown";
  const now = Date.now();
  let window = rateWindows.get(key);
  if (!window || window.resetsAt <= now) {
    window = { count: 0, resetsAt: now + env.RATE_LIMIT_WINDOW_MS };
    rateWindows.set(key, window);
  }
  window.count += 1;
  if (rateWindows.size > 10_000) {
    for (const [address, entry] of rateWindows)
      if (entry.resetsAt <= now) rateWindows.delete(address);
  }
  return window.count <= env.RATE_LIMIT_MAX;
}

function sendJson(
  response: ServerResponse,
  status: number,
  message: string,
  code: string,
): void {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify({ errors: [{ message, extensions: { code } }] }));
}

async function parseRequestBody(request: IncomingMessage): Promise<unknown> {
  const contentType = request.headers["content-type"]
    ?.split(";", 1)[0]
    ?.trim()
    .toLowerCase();
  if (contentType !== "application/json")
    throw new AppError(
      "Content-Type must be application/json",
      "BAD_USER_INPUT",
    );
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.byteLength;
    if (size > env.MAX_REQUEST_BYTES) {
      request.resume();
      throw new AppError(
        "Request body exceeds the configured size limit",
        "PAYLOAD_TOO_LARGE",
      );
    }
    chunks.push(buffer);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch {
    throw new AppError("Request body must be valid JSON", "BAD_USER_INPUT");
  }
}

async function handleRequest(
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  const url = new URL(
    request.url ?? "/",
    "http://" + (request.headers.host ?? "localhost"),
  );
  if (url.pathname === "/health" && request.method === "GET") {
    response.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
    });
    response.end(JSON.stringify({ status: "ok" }));
    return;
  }
  if (url.pathname !== "/graphql") {
    sendJson(response, 404, "Route was not found", "NOT_FOUND");
    return;
  }
  if (!corsHeaders(request, response)) {
    sendJson(response, 403, "Origin is not allowed", "FORBIDDEN");
    return;
  }
  if (request.method === "OPTIONS") {
    response.writeHead(204);
    response.end();
    return;
  }
  if (request.method !== "GET" && request.method !== "POST") {
    response.setHeader("Allow", "GET, POST, OPTIONS");
    sendJson(response, 405, "Method is not allowed", "BAD_USER_INPUT");
    return;
  }
  if (!checkRateLimit(request)) {
    response.setHeader(
      "Retry-After",
      String(Math.ceil(env.RATE_LIMIT_WINDOW_MS / 1000)),
    );
    sendJson(response, 429, "Too many requests", "RATE_LIMITED");
    return;
  }
  if (Buffer.byteLength(request.url ?? "", "utf8") > env.MAX_REQUEST_BYTES) {
    sendJson(
      response,
      413,
      "Request URL exceeds the configured size limit",
      "PAYLOAD_TOO_LARGE",
    );
    return;
  }
  try {
    const contentLength = Number(request.headers["content-length"] ?? 0);
    if (contentLength > env.MAX_REQUEST_BYTES) {
      request.resume();
      sendJson(
        response,
        413,
        "Request body exceeds the configured size limit",
        "PAYLOAD_TOO_LARGE",
      );
      return;
    }
    const body =
      request.method === "POST" ? await parseRequestBody(request) : undefined;
    const headers = new HeaderMap();
    for (const [name, value] of Object.entries(request.headers)) {
      if (value !== undefined)
        headers.set(name, Array.isArray(value) ? value.join(", ") : value);
    }
    const result = await apollo.executeHTTPGraphQLRequest({
      httpGraphQLRequest: {
        method: request.method,
        headers,
        search: url.search,
        body,
      },
      context: () => createContext(request),
    });
    for (const [name, value] of result.headers) response.setHeader(name, value);
    if (result.body.kind === "complete") {
      let status = result.status ?? 200;
      if (status >= 500) {
        try {
          const body = JSON.parse(result.body.string) as {
            errors?: Array<{ extensions?: { code?: string } }>;
          };
          const code = body.errors?.[0]?.extensions?.code;
          if (code === "UNAUTHENTICATED") status = 401;
          else if (code === "FORBIDDEN") status = 403;
          else if (code === "BAD_USER_INPUT") status = 400;
        } catch {
          /* Apollo already produced the response body. */
        }
      }
      response.writeHead(status);
      response.end(result.body.string);
    } else {
      response.writeHead(result.status ?? 200);
      for await (const chunk of result.body.asyncIterator)
        response.write(chunk);
      response.end();
    }
  } catch (error) {
    if (error instanceof AppError) {
      const status =
        error.extensions.code === "PAYLOAD_TOO_LARGE"
          ? 413
          : error.extensions.code === "BAD_USER_INPUT"
            ? 400
            : error.extensions.code === "UNAUTHENTICATED"
              ? 401
              : error.extensions.code === "FORBIDDEN"
                ? 403
                : 500;
      sendJson(response, status, error.message, String(error.extensions.code));
      return;
    }
    sendJson(
      response,
      500,
      "An unexpected server error occurred",
      "INTERNAL_SERVER_ERROR",
    );
  }
}

export async function startServer(): Promise<void> {
  await apollo.start();
  const httpServer = createHttpServer((request, response) => {
    void handleRequest(request, response);
  });
  await new Promise<void>((resolve, reject) => {
    httpServer.once("error", reject);
    httpServer.listen(env.PORT, () => {
      httpServer.removeListener("error", reject);
      resolve();
    });
  });
  console.log("Environment:", env.NODE_ENV);
  console.log("Introspection enabled:", env.NODE_ENV !== "production");
  const address = httpServer.address();
  const port = typeof address === "object" && address ? address.port : env.PORT;
  process.stdout.write(
    "RupeeNest GraphQL API listening on port " + port + "\n",
  );

  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    await apollo.stop();
    await db.close();
  };
  process.once("SIGINT", () => {
    void shutdown().finally(() => {
      process.exitCode = 0;
    });
  });
  process.once("SIGTERM", () => {
    void shutdown().finally(() => {
      process.exitCode = 0;
    });
  });
}
