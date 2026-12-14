fn main() {
    // tauri-build only watches its config files; without this, swapping the
    // icon set leaves the old icon embedded in the binary (dock icon in dev).
    println!("cargo:rerun-if-changed=icons");
    tauri_build::build()
}
