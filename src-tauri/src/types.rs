use serde::{Deserialize, Serialize};

pub use crate::request_file::RequestFile;
use std::collections::HashMap;

/// Everything needed to send one request, whatever the protocol.
/// `protocol` is "http" (or empty), "graphql", "trpc" or "grpc".
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct RequestSpec {
    pub protocol: String,
    pub url: String,
    pub method: String,
    pub headers: HashMap<String, String>,
    pub body: String,
    pub variables: String,
    pub grpc_method: String,
    pub grpc_proto: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScheduleConfig {
    #[serde(flatten)]
    pub spec: RequestSpec,
    pub mode: String,
    pub interval: u64,
    pub count: u32,
    #[serde(default)]
    pub start_time: String,
    pub stop_time: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ResponsePayload {
    pub timestamp: String,
    pub count: u32,
    pub method: String,
    pub status: u16,
    pub elapsed_ms: f64,
    pub url: String,
    pub body: String,
    pub headers: HashMap<String, String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ErrorPayload {
    pub timestamp: String,
    pub count: u32,
    pub error: String,
    pub elapsed_ms: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CountdownPayload {
    pub remaining: u64,
    pub total: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SentPayload {
    pub count: u32,
    pub target: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StatsPayload {
    pub total: u32,
    pub success: u32,
    pub success_pct: f64,
    pub avg_ms: f64,
    pub last_status: Option<u16>,
}

/// Result of a one-off send (test runner): a response, or no response at all.
#[derive(Debug, Clone, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum OnceResult {
    Response(ResponsePayload),
    Error(ErrorPayload),
}

/// A gRPC method as offered to the method picker.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GrpcMethodInfo {
    pub name: String,
    pub input: String,
    pub output: String,
    pub client_streaming: bool,
    pub server_streaming: bool,
}

/// A node in the collection tree handed to the frontend.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TreeNode {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub method: Option<String>,
    pub children: Vec<TreeNode>,
}

/// A named set of variables, stored as one file under `environments/`.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Environment {
    pub name: String,
    pub vars: HashMap<String, String>,
}

/// Self-contained export of a whole collection (tree + environments).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Bundle {
    pub name: String,
    pub root: BundleNode,
    pub environments: Vec<Environment>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BundleNode {
    pub name: String,
    pub is_dir: bool,
    pub request: Option<RequestFile>,
    pub children: Vec<BundleNode>,
}

#[cfg(test)]
mod tests {
    use super::ScheduleConfig;

    #[test]
    fn schedule_config_reads_flattened_spec() {
        let cfg: ScheduleConfig = serde_json::from_value(serde_json::json!({
            "protocol": "graphql", "url": "https://x/graphql", "method": "POST", "headers": {},
            "body": "{ ok }", "variables": "", "grpcMethod": "", "grpcProto": "",
            "mode": "count", "interval": 5, "count": 3, "startTime": "", "stopTime": ""
        })).unwrap();
        assert_eq!((cfg.spec.protocol.as_str(), cfg.interval, cfg.count), ("graphql", 5, 3));
    }
}
