//! One entry point for every protocol Ohayo speaks: plain HTTP, GraphQL, tRPC and gRPC.
//! GraphQL and tRPC are HTTP underneath, so they are shaped here and sent by `http_client`.
use std::collections::HashMap;
use chrono::Local;
use reqwest::{Client, Url};
use serde_json::{json, Value};
use crate::grpc;
use crate::http_client::{make_request, RequestResult};
use crate::types::{ErrorPayload, RequestSpec};

pub async fn execute(client: &Client, spec: &RequestSpec, count: u32) -> RequestResult {
    match spec.protocol.as_str() {
        "graphql" => graphql(client, spec, count).await,
        "trpc" => trpc(client, spec, count).await,
        "grpc" => grpc::call(spec, count).await,
        _ => make_request(client, &spec.url, &spec.method, &spec.headers, &spec.body, count).await,
    }
}

/// POST `{ query, variables }` as JSON. `body` holds the query document.
async fn graphql(client: &Client, spec: &RequestSpec, count: u32) -> RequestResult {
    let variables = match parse_json(&spec.variables) {
        Ok(v) => v,
        Err(e) => return input_error(count, format!("Variables aren't valid JSON: {e}")),
    };
    let mut payload = json!({ "query": spec.body });
    if !variables.is_null() {
        payload["variables"] = variables;
    }
    let headers = with_json_headers(&spec.headers);
    let res = make_request(client, &spec.url, "POST", &headers, &payload.to_string(), count).await;
    relabel(res, "GQL")
}

/// tRPC over HTTP: `url` already ends in the procedure path (…/trpc/user.byId).
/// Queries go out as GET with `?input=<json>`, mutations as POST with a JSON body.
async fn trpc(client: &Client, spec: &RequestSpec, count: u32) -> RequestResult {
    let input = spec.body.trim();
    if let Err(e) = parse_json(input) {
        return input_error(count, format!("Input isn't valid JSON: {e}"));
    }
    let mutation = matches!(spec.method.to_ascii_uppercase().as_str(), "MUTATION" | "POST");
    let headers = with_json_headers(&spec.headers);
    let res = if mutation {
        make_request(client, &spec.url, "POST", &headers, input, count).await
    } else {
        let url = if input.is_empty() {
            spec.url.clone()
        } else {
            match Url::parse_with_params(&spec.url, &[("input", input)]) {
                Ok(u) => u.to_string(),
                Err(e) => return input_error(count, format!("Invalid URL: {e}")),
            }
        };
        make_request(client, &url, "GET", &headers, "", count).await
    };
    relabel(res, "TRPC")
}

fn parse_json(s: &str) -> Result<Value, serde_json::Error> {
    if s.trim().is_empty() { Ok(Value::Null) } else { serde_json::from_str(s) }
}

/// Add JSON content negotiation unless the user set their own.
fn with_json_headers(headers: &HashMap<String, String>) -> HashMap<String, String> {
    let mut out = headers.clone();
    let has = |name: &str| headers.keys().any(|k| k.eq_ignore_ascii_case(name));
    if !has("content-type") {
        out.insert("Content-Type".into(), "application/json".into());
    }
    if !has("accept") {
        out.insert("Accept".into(), "application/json".into());
    }
    out
}

fn relabel(res: RequestResult, label: &str) -> RequestResult {
    match res {
        RequestResult::Success(mut p) => { p.method = label.into(); RequestResult::Success(p) }
        other => other,
    }
}

/// A request that never left the machine because its input was malformed.
pub fn input_error(count: u32, error: String) -> RequestResult {
    RequestResult::Failure(ErrorPayload {
        timestamp: Local::now().format("%H:%M:%S").to_string(),
        count,
        error,
        elapsed_ms: 0.0,
    })
}
