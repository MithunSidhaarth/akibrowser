plugins {
    // AGP 9 compiles Kotlin itself (built-in Kotlin, KGP 2.2.10), so the
    // kotlin-android plugin is not applied; only the Compose compiler is.
    id("com.android.application") version "9.1.1" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.2.10" apply false
}
