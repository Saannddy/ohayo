//! Dynamic gRPC calls: JSON in, JSON out, no generated code. Unary and
//! server-streaming methods are supported; gRPC status maps onto HTTP-like codes
//! so the log, stats and test runner treat every protocol the same way.
use std::collections::HashMap;
use std::time::{Duration, Instant};
use chrono::Local;
use prost_reflect::{DynamicMessage, MethodDescriptor, SerializeOptions};
use tonic::codegen::http::uri::PathAndQuery;
use tonic::metadata::{MetadataKey, MetadataMap, MetadataValue};
use tonic::transport::{Channel, ClientTlsConfig, Endpoint};
use tonic::Status;
use crate::grpc_codec::{error_chain, http_status, DynCodec};
use crate::grpc_schema::{find_method, load_pool};
use crate::http_client::RequestResult;
use crate::protocols::input_error;
use crate::types::{GrpcMethodInfo, RequestSpec, ResponsePayload};

const TIMEOUT: Duration = Duration::from_secs(10);
const MAX_STREAM_MESSAGES: usize = 100;

/// "localhost:50051" → "http://localhost:50051"; https:// turns on TLS.
pub fn normalize_url(url: &str) -> String {
    let url = url.trim().trim_end_matches('/');
    if url.contains("://") { url.to_string() } else { format!("http://{url}") }
}

pub async fn connect(url: &str) -> Result<Channel, String> {
    let url = normalize_url(url);
    let mut ep = Endpoint::from_shared(url.clone())
        .map_err(|e| format!("Invalid address {url}: {e}"))?
        .connect_timeout(TIMEOUT)
        .timeout(TIMEOUT);
    if url.starts_with("https://") {
        ep = ep.tls_config(ClientTlsConfig::new().with_native_roots()).map_err(|e| e.to_string())?;
    }
    ep.connect().await.map_err(|e| error_chain(&e))
}

pub async fn call(spec: &RequestSpec, count: u32) -> RequestResult {
    let ts = Local::now().format("%H:%M:%S").to_string();
    let start = Instant::now();
    let method = match prepare(spec).await {
        Ok(m) => m,
        Err(e) => return input_error(count, e),
    };
    let body = if spec.body.trim().is_empty() { "{}" } else { spec.body.as_str() };
    let mut de = serde_json::Deserializer::from_str(body);
    let input = match DynamicMessage::deserialize(method.input(), &mut de) {
        Ok(m) => m,
        Err(e) => return input_error(count, format!("Message doesn't fit {}: {e}", method.input().full_name())),
    };
    let channel = match connect(&spec.url).await {
        Ok(c) => c,
        Err(e) => return fail(ts, count, e, start),
    };
    let mut grpc = tonic::client::Grpc::new(channel);
    if let Err(e) = grpc.ready().await {
        return fail(ts, count, error_chain(&e), start);
    }
    let path = format!("/{}/{}", method.parent_service().full_name(), method.name());
    let path = PathAndQuery::try_from(path).expect("service names are valid paths");
    let mut req = tonic::Request::new(input);
    for (k, v) in &spec.headers {
        if let (Ok(k), Ok(v)) = (MetadataKey::from_bytes(k.to_lowercase().as_bytes()), MetadataValue::try_from(v.as_str())) {
            req.metadata_mut().insert(k, v);
        }
    }
    let codec = DynCodec(method.output());

    let outcome = if method.is_server_streaming() {
        match grpc.server_streaming(req, path, codec).await {
            Ok(resp) => {
                let headers = metadata_map(resp.metadata());
                let mut stream = resp.into_inner();
                let mut items = Vec::new();
                let read = tokio::time::timeout(TIMEOUT, async {
                    while items.len() < MAX_STREAM_MESSAGES {
                        match stream.message().await? {
                            Some(m) => items.push(to_json(&m)),
                            None => break,
                        }
                    }
                    Ok::<(), Status>(())
                }).await;
                match read {
                    Ok(Err(s)) => Err(s),
                    _ => Ok((serde_json::Value::Array(items), headers)),
                }
            }
            Err(s) => Err(s),
        }
    } else {
        grpc.unary(req, path, codec).await.map(|r| (to_json(r.get_ref()), metadata_map(r.metadata())))
    };
    let elapsed_ms = start.elapsed().as_secs_f64() * 1000.0;
    let url = format!("{}/{}", normalize_url(&spec.url), spec.grpc_method.trim_start_matches('/'));

    let (status, body, headers) = match outcome {
        Ok((json, mut h)) => {
            h.insert("grpc-status".into(), "0".into());
            (200, serde_json::to_string_pretty(&json).unwrap_or_default(), h)
        }
        Err(s) => {
            let mut h = metadata_map(s.metadata());
            h.insert("grpc-status".into(), (s.code() as i32).to_string());
            h.insert("grpc-message".into(), s.message().to_string());
            let json = serde_json::json!({ "code": format!("{:?}", s.code()), "grpcStatus": s.code() as i32, "message": s.message() });
            (http_status(s.code()), serde_json::to_string_pretty(&json).unwrap_or_default(), h)
        }
    };
    RequestResult::Success(ResponsePayload {
        timestamp: ts, count, method: "GRPC".into(), status, elapsed_ms, url, body, headers,
    })
}

async fn prepare(spec: &RequestSpec) -> Result<MethodDescriptor, String> {
    let pool = load_pool(&spec.url, &spec.grpc_proto, false).await?;
    let method = find_method(&pool, &spec.grpc_method)?;
    if method.is_client_streaming() {
        return Err("Client-streaming methods aren't supported yet".into());
    }
    Ok(method)
}

/// Every method the schema offers, for the picker.
pub async fn list_methods(url: &str, proto: &str, refresh: bool) -> Result<Vec<GrpcMethodInfo>, String> {
    let pool = load_pool(url, proto, refresh).await?;
    let mut out: Vec<GrpcMethodInfo> = pool
        .services()
        .filter(|s| !s.full_name().starts_with("grpc.reflection."))
        .flat_map(|s| s.methods().collect::<Vec<_>>())
        .map(|m| GrpcMethodInfo {
            name: format!("{}/{}", m.parent_service().full_name(), m.name()),
            input: m.input().full_name().into(),
            output: m.output().full_name().into(),
            client_streaming: m.is_client_streaming(),
            server_streaming: m.is_server_streaming(),
        })
        .collect();
    out.sort_by(|a, b| a.name.cmp(&b.name));
    Ok(out)
}

/// A JSON skeleton of the method's input message, every field at its default.
pub async fn example_message(url: &str, proto: &str, method: &str) -> Result<String, String> {
    let pool = load_pool(url, proto, false).await?;
    let m = find_method(&pool, method)?;
    Ok(serde_json::to_string_pretty(&to_json(&DynamicMessage::new(m.input()))).unwrap_or_default())
}

fn to_json(msg: &DynamicMessage) -> serde_json::Value {
    let opts = SerializeOptions::new().skip_default_fields(false);
    msg.serialize_with_options(serde_json::value::Serializer, &opts).unwrap_or_default()
}

fn metadata_map(md: &MetadataMap) -> HashMap<String, String> {
    md.clone()
        .into_headers()
        .iter()
        .map(|(k, v)| (k.to_string(), v.to_str().unwrap_or("<binary>").to_string()))
        .collect()
}

fn fail(timestamp: String, count: u32, error: String, start: Instant) -> RequestResult {
    RequestResult::Failure(crate::types::ErrorPayload {
        timestamp, count, error, elapsed_ms: start.elapsed().as_secs_f64() * 1000.0,
    })
}
