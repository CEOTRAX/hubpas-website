# Android download

The [website download card](https://www.hubpas.com/#get-hubpas) offers signed 64-bit and 32-bit Android releases for version 1.0.51 (version code 52).

| Release | Firebase Storage object | Size | SHA-256 |
| --- | --- | ---: | --- |
| arm64 | `downloads/Hubpas-1.0.51-arm64-bbede478.apk` | 73,369,866 bytes | `bbede4780803b5e3ae4851403ea011747ce9e1fb8b94c528f056712d5e2058ac` |
| armv7 | `downloads/Hubpas-1.0.51-armv7-1d45dc75.apk` | 62,040,666 bytes | `1d45dc755171b0e5ac22aad5d3b66df29ee1ec2f68ee2b2e3217caf483a6f4ca` |

Both are non-debuggable release builds of `com.hubpasstudio.hubpas`, signed by the existing Hubpas certificate. Signature, alignment, ABI, native class, and bundled web asset verification passed. The APKs are excluded from Git due to size.

For a later signed release, verify package, signature, version and supported architectures, then run `node server/upload-apk-resilient.cjs <release.apk> <version> <expected-sha256> [arm64|armv7]` with the configured local Firebase account. Publish each URL only after checking its download headers and size.
