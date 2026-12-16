//! Where gRPC message shapes come from: a local `.proto` file (compiled in-process
//! with protox) or the server's reflection service. Pools are cached per source.
use std::collections::{HashMap, HashSet};
use std::path::Path;
use std::sync::{Mutex, OnceLock};
use prost::Message;
use prost_reflect::prost_types::FileDescriptorProto;
use prost_reflect::{DescriptorPool, MethodDescriptor};
use tonic::client::Grpc;
use tonic::codegen::http::uri::PathAndQuery;
use tonic::transport::Channel;
use tonic_prost::ProstCodec;
use tonic_reflection::pb::v1::{
    server_reflection_request::MessageRequest, server_reflection_response::MessageResponse,
    ServerReflectionRequest, ServerReflectionResponse,
};

/// v1 first; v1alpha for older servers. The wire format is identical.
const REFLECTION_PATHS: [&str; 2] = [
    "/grpc.reflection.v1.ServerReflection/ServerReflectionInfo",
    "/grpc.reflection.v1alpha.ServerReflection/ServerReflectionInfo",
];

fn cache() -> &'static Mutex<HashMap<String, DescriptorPool>> {
    static POOLS: OnceLock<Mutex<HashMap<String, DescriptorPool>>> = OnceLock::new();
    POOLS.get_or_init(Default::default)
}

/// Descriptor pool for this target. `proto` empty → server reflection.
pub async fn load_pool(url: &str, proto: &str, refresh: bool) -> Result<DescriptorPool, String> {
    let key = if proto.is_empty() {
        format!("reflect:{url}")
    } else {
        let mtime = std::fs::metadata(proto).and_then(|m| m.modified()).ok();
        format!("proto:{proto}:{mtime:?}")
    };
    if !refresh {
        if let Some(pool) = cache().lock().unwrap().get(&key) {
            return Ok(pool.clone());
        }
    }
    let pool = if proto.is_empty() {
        let channel = crate::grpc::connect(url).await?;
        from_reflection(&channel).await?
    } else {
        compile_proto(proto)?
    };
    cache().lock().unwrap().insert(key, pool.clone());
    Ok(pool)
}

/// Compile a `.proto` file; imports resolve from its folder and up to three parents.
fn compile_proto(path: &str) -> Result<DescriptorPool, String> {
    let file = Path::new(path);
    if !file.is_file() {
        return Err(format!("Proto file not found: {path}"));
    }
    let includes: Vec<&Path> = file.ancestors().skip(1).take(4).collect();
    let mut compiler = protox::Compiler::new(&includes).map_err(|e| e.to_string())?;
    compiler.include_imports(true);
    compiler.open_file(file).map_err(|e| format!("Couldn't compile {path}: {e}"))?;
    Ok(compiler.descriptor_pool())
}

/// "pkg.Service/Method" (or "pkg.Service.Method") → its descriptor.
pub fn find_method(pool: &DescriptorPool, full: &str) -> Result<MethodDescriptor, String> {
    let full = full.trim().trim_start_matches('/');
    let (svc, name) = full
        .rsplit_once('/')
        .or_else(|| full.rsplit_once('.'))
        .ok_or_else(|| "Pick a method, like package.Service/Method".to_string())?;
    let service = pool
        .get_service_by_name(svc)
        .ok_or_else(|| format!("Service {svc} isn't in the schema"))?;
    let found = service.methods().find(|m| m.name() == name);
    found.ok_or_else(|| format!("Method {name} isn't on {svc}"))
}

// ── Server reflection ───────────────────────────────────────────────────

async fn from_reflection(channel: &Channel) -> Result<DescriptorPool, String> {
    let mut last_err = String::new();
    for path in REFLECTION_PATHS {
        match reflect_with(channel, path).await {
            Ok(pool) => return Ok(pool),
            Err(e) => last_err = e,
        }
    }
    Err(format!("Server reflection unavailable ({last_err}). Pick a .proto file instead."))
}

async fn reflect_with(channel: &Channel, path: &'static str) -> Result<DescriptorPool, String> {
    let services = match ask(channel, path, MessageRequest::ListServices(String::new())).await? {
        MessageResponse::ListServicesResponse(r) => r.service.into_iter().map(|s| s.name),
        _ => return Err("unexpected reply to list services".into()),
    };
    let mut files: HashMap<String, FileDescriptorProto> = HashMap::new();
    for svc in services.filter(|s| !s.starts_with("grpc.reflection.")) {
        let reply = ask(channel, path, MessageRequest::FileContainingSymbol(svc)).await?;
        add_files(&mut files, reply)?;
    }
    // Fetch any imports the server didn't send along (bounded, in case of cycles).
    for _ in 0..16 {
        let have: HashSet<&String> = files.keys().collect();
        let missing: Vec<String> = files
            .values()
            .flat_map(|f| f.dependency.iter())
            .filter(|d| !have.contains(d))
            .cloned()
            .collect();
        if missing.is_empty() { break; }
        for name in missing {
            let reply = ask(channel, path, MessageRequest::FileByFilename(name)).await?;
            add_files(&mut files, reply)?;
        }
    }
    let mut pool = DescriptorPool::new();
    pool.add_file_descriptor_protos(files.into_values()).map_err(|e| e.to_string())?;
    Ok(pool)
}

fn add_files(files: &mut HashMap<String, FileDescriptorProto>, reply: MessageResponse) -> Result<(), String> {
    let MessageResponse::FileDescriptorResponse(r) = reply else {
        return Err("unexpected reflection reply".into());
    };
    for bytes in r.file_descriptor_proto {
        let fd = FileDescriptorProto::decode(bytes.as_slice()).map_err(|e| e.to_string())?;
        files.insert(fd.name().to_string(), fd);
    }
    Ok(())
}

/// One request on a fresh reflection stream, one reply back.
async fn ask(channel: &Channel, path: &'static str, req: MessageRequest) -> Result<MessageResponse, String> {
    let mut grpc = Grpc::new(channel.clone());
    grpc.ready().await.map_err(|e| e.to_string())?;
    let msg = ServerReflectionRequest { host: String::new(), message_request: Some(req) };
    let stream = tokio_stream::iter(vec![msg]);
    let codec = ProstCodec::<ServerReflectionRequest, ServerReflectionResponse>::default();
    let resp = grpc
        .streaming(tonic::Request::new(stream), PathAndQuery::from_static(path), codec)
        .await
        .map_err(|s| format!("{:?}: {}", s.code(), s.message()))?;
    let reply = resp
        .into_inner()
        .message()
        .await
        .map_err(|s| s.message().to_string())?
        .ok_or("empty reflection reply")?;
    match reply.message_response {
        Some(MessageResponse::ErrorResponse(e)) => Err(e.error_message),
        Some(m) => Ok(m),
        None => Err("empty reflection reply".into()),
    }
}
