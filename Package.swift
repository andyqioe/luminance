// swift-tools-version: 6.2

import PackageDescription

/// The SwiftUI kit. The web version is in `package.json`. Both use the tokens in `src/tokens`.
let package = Package(
    name: "luminance",
    platforms: [.iOS(.v26), .macOS(.v26)],
    products: [
        .library(name: "luminance", targets: ["luminance"])
    ],
    targets: [
        .target(name: "luminance", path: "swift/kit"),
        .testTarget(name: "luminance_tests", dependencies: ["luminance"], path: "swift/tests"),
    ]
)
