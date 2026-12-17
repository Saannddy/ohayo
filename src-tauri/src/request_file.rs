use serde::{Deserialize, Deserializer, Serialize};
use std::collections::HashMap;

/// A single saved request, stored as one `.ohy` file inside a collection folder.
/// Every field is optional on disk so hand- or AI-written files stay small;
/// `body`, `variables`, `interval` and `count` also accept JSON values, not just strings.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct RequestFile {
    pub kind: String,
    pub name: String,
    pub protocol: String,
    pub url: String,
    pub method: String,
    pub headers: HashMap<String, String>,
    #[serde(deserialize_with = "string_or_json")]
    pub body: String,
    #[serde(deserialize_with = "string_or_json", skip_serializing_if = "String::is_empty")]
    pub variables: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub grpc_method: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub grpc_proto: String,
    pub mode: String,
    #[serde(deserialize_with = "string_or_json")]
    pub interval: String,
    #[serde(deserialize_with = "string_or_json")]
    pub count: String,
    pub start_time: String,
    pub stop_time: String,
    /// Test expectations; interpreted by the frontend test runner.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expect: Option<serde_json::Value>,
}

impl Default for RequestFile {
    fn default() -> Self {
        Self {
            kind: "request".into(),
            name: String::new(),
            protocol: "http".into(),
            url: String::new(),
            method: "GET".into(),
            headers: HashMap::new(),
            body: String::new(),
            variables: String::new(),
            grpc_method: String::new(),
            grpc_proto: String::new(),
            mode: "single".into(),
            interval: "5".into(),
            count: "1".into(),
            start_time: String::new(),
            stop_time: String::new(),
            expect: None,
        }
    }
}

impl RequestFile {
    /// Short label for the sidebar badge: the HTTP method, or the protocol.
    pub fn badge(&self) -> String {
        match self.protocol.as_str() {
            "graphql" => "GQL".into(),
            "trpc" => "TRPC".into(),
            "grpc" => "GRPC".into(),
            _ => self.method.clone(),
        }
    }
}

/// Accept a string as-is, or any other JSON value as its pretty-printed text.
fn string_or_json<'de, D: Deserializer<'de>>(d: D) -> Result<String, D::Error> {
    Ok(match serde_json::Value::deserialize(d)? {
        serde_json::Value::String(s) => s,
        serde_json::Value::Null => String::new(),
        serde_json::Value::Number(n) => n.to_string(),
        other => serde_json::to_string_pretty(&other).unwrap_or_default(),
    })
}

#[cfg(test)]
mod tests {
    use super::RequestFile;

    #[test]
    fn minimal_file_gets_defaults() {
        let r: RequestFile = serde_json::from_str(r#"{ "url": "https://x.dev/health" }"#).unwrap();
        assert_eq!((r.kind.as_str(), r.protocol.as_str(), r.method.as_str(), r.mode.as_str()), ("request", "http", "GET", "single"));
        assert!(r.expect.is_none());
    }

    #[test]
    fn json_values_become_text() {
        let r: RequestFile = serde_json::from_str(r#"{
            "protocol": "grpc", "url": "localhost:50051", "grpcMethod": "demo.Greeter/SayHello",
            "body": { "name": "pj" }, "interval": 30, "count": 3,
            "expect": { "status": 200, "json": { "$.message": { "contains": "pj" } } }
        }"#).unwrap();
        assert_eq!(serde_json::from_str::<serde_json::Value>(&r.body).unwrap()["name"], "pj");
        assert_eq!((r.interval.as_str(), r.count.as_str()), ("30", "3"));
        assert_eq!(r.badge(), "GRPC");
        assert_eq!(r.expect.unwrap()["status"], 200);
    }

    #[test]
    fn legacy_file_still_loads_and_round_trips() {
        let old = r#"{"kind":"request","name":"Ping","url":"https://a","method":"POST","headers":{"A":"1"},
            "body":"{}","mode":"continuous","interval":"5","count":"10","startTime":"","stopTime":"23:59"}"#;
        let r: RequestFile = serde_json::from_str(old).unwrap();
        let out = serde_json::to_string(&r).unwrap();
        assert!(!out.contains("grpcMethod") && !out.contains("expect"));
        assert_eq!(r.protocol, "http");
    }
}
