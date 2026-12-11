plugins {
    // AGP 9 compiles Kotlin itself (built-in Kotlin), so the kotlin-android
    // plugin is not applied in :app; it is only declared here so its version
    // (KGP on the build classpath) is the compiler AGP uses. The Compose compiler plugin's version also sets
    // the Kotlin compiler AGP uses: it must be at least the kotlin-stdlib that
    // GeckoView pulls in (2.4.x for GeckoView 162).
    id("com.android.application") version "9.1.1" apply false
    id("org.jetbrains.kotlin.android") version "2.4.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.4.21" apply false
}
