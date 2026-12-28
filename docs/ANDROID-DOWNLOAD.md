# Android download

The [website download card](https://www.hubpas.com/#get-hubpas) offers Hubpas 1.0.96 (version code 97) for Android 8.0 and later. The universal APK includes arm64-v8a, armeabi-v7a, x86 and x86_64.

| Field | Verified value |
| --- | --- |
| Package | `com.hubpasstudio.hubpas` |
| Firebase Storage object | `downloads/Hubpas-1.0.96-844c5ab2.apk` |
| Size | 36,627,704 bytes (35 MiB) |
| SHA-256 | `844c5ab22eeda61fe6aeda397d113b15665f433add18541e936311724feab12f` |
| Signing certificate SHA-256 | `166d6ea0ca77c0ed8e9a5702047b363d148d7ed33cc4a1f7d72b2d266e3485bb` |

The APK passed Android signature and alignment checks. The binary stays in Firebase Storage outside Git.

For a later universal release, verify the package, signature, version and CPU architectures. Run `node server/upload-apk-resilient.cjs <release.apk> <version> <expected-sha256> universal` with the configured Firebase account. Check the downloaded file against the expected SHA-256 before updating the website link and its test.
