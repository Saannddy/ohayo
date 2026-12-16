# The `.ohy` format

Ohayo keeps a collection as a plain folder of JSON files with the `.ohy` extension. You can write them by hand, generate them, or ask an AI assistant to write them. The test runner re-reads the folder each time it starts, so new files are picked up without restarting.

This page is the full reference. If you only want an AI to write tests for you, skip to [Asking an AI to write tests](#asking-an-ai-to-write-tests).

## Collection layout

```
my-api/
├── collection.ohy          { "name": "My API", "schema": 1 }
├── environments/
│   ├── local.ohy           { "name": "local", "vars": { "baseUrl": "http://localhost:3000" } }
│   └── prod.ohy
├── Health.ohy              one request per file
└── users/                  folders nest as deep as you like
    ├── Get user.ohy
    └── Create user.ohy
```

- `collection.ohy` in the root names the collection. Request files never use that name.
- Files in `environments/` hold variables. `{{name}}` in a request's URL, headers, body, GraphQL variables or gRPC method is replaced with the active environment's value. Unknown variables are left as they are.
- Every other `.ohy` file is a request. The file name (without `.ohy`) is the name shown in the sidebar.

## Request files

Every field is optional except `url`. Missing fields get the defaults below, so a request can be this short:

```json
{ "url": "{{baseUrl}}/health" }
```

| Field | Type | Default | Meaning |
|---|---|---|---|
| `kind` | `"request"` | `"request"` | Always `"request"`. |
| `name` | string | file name | Display name. Ohayo keeps it in step with the file name. |
| `protocol` | `"http"`, `"graphql"`, `"trpc"`, `"grpc"` | `"http"` | How the request is sent. See below. |
| `url` | string | | Endpoint. For gRPC, the server address. |
| `method` | string | `"GET"` | HTTP verb. For tRPC, `"QUERY"` or `"MUTATION"`. Ignored for GraphQL and gRPC. |
| `headers` | object of strings | `{}` | Request headers. For gRPC these are sent as metadata. |
| `body` | string or JSON | `""` | HTTP body, GraphQL query, tRPC input, or gRPC message. JSON values are accepted and stored as text. |
| `variables` | string or JSON | `""` | GraphQL variables. |
| `grpcMethod` | string | `""` | gRPC method as `package.Service/Method`. |
| `grpcProto` | string | `""` | Path to a `.proto` file, relative to the collection root or absolute. Empty means use server reflection. |
| `mode` | `"single"`, `"count"`, `"continuous"` | `"single"` | What the Send button does: once, N times, or until a stop time. The test runner always sends once. |
| `interval` | number or string | `"5"` | Seconds between sends in `count` and `continuous` mode. |
| `count` | number or string | `"1"` | How many sends in `count` mode. |
| `startTime`, `stopTime` | `"HH:MM"` | `""` | Window for `continuous` mode. |
| `expect` | object | none | Test expectations. See [Expectations](#expectations). |

Requests time out after 10 seconds.

## Protocols

### HTTP

```json
{
  "url": "{{baseUrl}}/users",
  "method": "POST",
  "headers": { "Content-Type": "application/json", "Authorization": "Bearer {{token}}" },
  "body": { "name": "Ann" }
}
```

The body is sent only with `POST`, `PUT` and `PATCH`.

### GraphQL

Sent as `POST url` with the JSON body `{ "query": body, "variables": variables }`. `Content-Type` and `Accept` default to `application/json`.

```json
{
  "protocol": "graphql",
  "url": "{{baseUrl}}/graphql",
  "body": "query User($id: ID!) { user(id: $id) { id name } }",
  "variables": { "id": "1" }
}
```

GraphQL servers usually answer `200` even when the query fails. The test runner therefore fails any GraphQL response that has a non-empty `errors` array, unless the request's `expect.json` checks a path under `$.errors` itself.

### tRPC

The URL ends in the procedure path, the way tRPC's HTTP adapter serves it.

- `"method": "QUERY"` sends `GET url?input=<body as JSON>`. Leave `body` empty for procedures without input.
- `"method": "MUTATION"` sends `POST url` with the body as JSON.

```json
{
  "protocol": "trpc",
  "url": "{{baseUrl}}/api/trpc/user.byId",
  "method": "QUERY",
  "body": { "id": 1 }
}
```

Responses come back as tRPC sends them, for example `{ "result": { "data": … } }`, so test paths start with `$.result.data`. If the server uses the superjson transformer, wrap the input as `{ "json": … }` and expect `$.result.data.json…`. Batched calls are not used.

### gRPC

```json
{
  "protocol": "grpc",
  "url": "localhost:50051",
  "grpcMethod": "helloworld.Greeter/SayHello",
  "grpcProto": "protos/helloworld.proto",
  "headers": { "authorization": "Bearer {{token}}" },
  "body": { "name": "Ann" }
}
```

- **Address:** `host:port` or `http://host:port` is plaintext. `https://host:port` uses TLS with the system's trusted roots.
- **Schema:** with `grpcProto` set, Ohayo compiles that file itself (no `protoc` needed). Imports resolve from the file's folder and up to three parent folders, and the standard `google/protobuf/*` files are built in. With `grpcProto` empty, Ohayo asks the server through gRPC server reflection (v1, falling back to v1alpha).
- **Message:** `body` is the request message in protobuf's canonical JSON mapping (camelCase field names; snake_case is also accepted). Responses are shown in the same mapping, with fields at their default values included.
- **Kinds of method:** unary and server-streaming. A server stream is collected into a JSON array, up to 100 messages or 10 seconds. Client-streaming and bidirectional methods are not supported.
- **Status:** gRPC status codes are mapped to HTTP-style codes so filters, stats and tests treat every protocol alike. The original code is in the `grpc-status` response header.

| gRPC status | Shown as |
|---|---|
| OK | 200 |
| INVALID_ARGUMENT, FAILED_PRECONDITION, OUT_OF_RANGE | 400 |
| UNAUTHENTICATED | 401 |
| PERMISSION_DENIED | 403 |
| NOT_FOUND | 404 |
| ALREADY_EXISTS, ABORTED | 409 |
| RESOURCE_EXHAUSTED | 429 |
| CANCELLED | 499 |
| UNKNOWN, INTERNAL, DATA_LOSS | 500 |
| UNIMPLEMENTED | 501 |
| UNAVAILABLE | 503 |
| DEADLINE_EXCEEDED | 504 |

A failed call has a JSON body like `{ "code": "NotFound", "grpcStatus": 5, "message": "…" }`.

## Expectations

`expect` says what a passing response looks like. Every key is optional, and every check must pass. With no `expect` at all, a request passes on any 2xx status.

```json
"expect": {
  "status": 200,
  "maxMs": 800,
  "headers": { "content-type": "application/json" },
  "bodyContains": ["\"ok\""],
  "json": {
    "$.data.user.id": 1,
    "$.data.user.email": { "matches": "@example\\.com$" },
    "$.data.user.roles": { "contains": "admin", "length": 2 },
    "$.data.user.deletedAt": { "exists": false }
  }
}
```

| Key | Value | Passes when |
|---|---|---|
| `status` | `200`, `"2xx"`, or a list such as `[200, 201]` | The status matches any entry. Default: `"2xx"`. |
| `maxMs` | number | The response arrived within this many milliseconds. |
| `headers` | `{ name: text }` or `{ name: matcher }` | Header names are matched in any case. Plain text means "contains", ignoring case. |
| `bodyContains` | string or list of strings | The raw body contains each one. |
| `json` | `{ path: value }` or `{ path: matcher }` | The body is JSON and each path holds that exact value or satisfies the matcher. |

**Paths** start at `$`: `$.a.b`, `$.items[0].name`, `$["odd key"]`, and `.length` on arrays and strings. A gRPC server stream is an array, so its paths start `$[0]`.

**Matchers** are objects made only of these keys. Any mix is allowed; all must hold.

| Matcher | Example | Passes when |
|---|---|---|
| `exists` | `{ "exists": false }` | The path is present (or absent, for `false`). Other matchers imply `exists: true`. |
| `equals` | `{ "equals": [1, 2] }` | Deep equality. A plain value without a matcher does the same. |
| `contains` | `{ "contains": "Ann" }` | A string contains the text, or an array contains the element. |
| `matches` | `{ "matches": "^v\\d+$" }` | The value, as text, matches the regular expression. |
| `oneOf` | `{ "oneOf": ["active", "pending"] }` | The value equals one of the list. |
| `type` | `{ "type": "array" }` | `string`, `number`, `boolean`, `object`, `array` or `null`. |
| `length` | `{ "length": 3 }` | The array or string has this length. |
| `gt`, `gte`, `lt`, `lte` | `{ "gte": 1, "lt": 100 }` | Numeric comparison. |

## Running tests

- **Whole collection:** the flask button in the sidebar toolbar, or Run all tests on the Tests page.
- **One folder:** hover a folder in the sidebar and click its flask button.
- **One request:** open it, go to the Tests tab, and click Run check.

Requests run one at a time, in sidebar order, against the active environment. The Tests page lists each result. **Copy for AI** puts a Markdown report on the clipboard, and **Export** saves it as Markdown, JSON or JUnit XML (for CI dashboards). Header values that look like credentials (authorization, cookies, tokens, keys, passwords) are replaced with `‹redacted›` in every report and log export.

## Asking an AI to write tests

Give the assistant this file and a description of your API (an OpenAPI spec, a GraphQL schema, `.proto` files, or example requests), then ask for something like:

> Read docs/OHY_FORMAT.md. Write Ohayo test files for the endpoints below into `tests/` in my collection, one `.ohy` file per case, grouped in folders by resource. Use `{{baseUrl}}` for the host and put it in `environments/local.ohy`. Give every file an `expect` block that checks the status and the important fields. Include failure cases too, such as unknown IDs and missing auth.

Then open the collection in Ohayo and run the folder. If something fails, use **Copy for AI** on the Tests page and paste the report back to the assistant: it holds each failed check with the request that was sent and the response that came back.

The `examples/demo` folder in this repository is a small working collection to copy from.
