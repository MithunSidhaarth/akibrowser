plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "app.akibrowser.android"
    compileSdk = 37  // GeckoView 162+ and current androidx need 37

    defaultConfig {
        applicationId = "app.akibrowser.android"
        minSdk = 26
        targetSdk = 36
        versionCode = (project.findProperty("versionCode") as String?)?.toInt() ?: 1
        // CI passes -PversionName from the android-v* tag so the installed
        // version matches the release; local and untagged builds get the default.
        versionName = (project.findProperty("versionName") as String?)?.takeIf { it.isNotBlank() } ?: "2.0.0"
    }

    // One APK per CPU type keeps each download small (the engine is native code).
    // AGP cannot build an .aab from a build that also splits per ABI
    // (issuetracker.google.com/402800800), so the splits are off for bundle builds.
    val buildingBundle = gradle.startParameter.taskNames.any { it.contains("bundle", ignoreCase = true) }
    splits {
        abi {
            isEnable = !buildingBundle
            reset()
            include("arm64-v8a", "armeabi-v7a", "x86_64")
            isUniversalApk = false
        }
    }

    signingConfigs {
        create("release") {
            val store = System.getenv("AKI_KEYSTORE")
            if (store != null && file(store).exists()) {
                storeFile = file(store)
                storePassword = System.getenv("AKI_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("AKI_KEY_ALIAS")
                keyPassword = System.getenv("AKI_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            // Without an upload key (no secret set) the release build is signed with
            // the debug key so it can still be sideloaded for testing.
            signingConfig = if (System.getenv("AKI_KEYSTORE") != null) signingConfigs.getByName("release") else signingConfigs.getByName("debug")
            // No test hooks in release: GATE_TIMEOUT_MS_OVERRIDE is defined only in
            // the debug block below, so src/release cannot reference it and CI
            // asserts it is absent from the release build.
        }
        debug {
            // Lets the ad-block smoke test force uBlock Origin to come up "late" so
            // it can check the late-start reload path: pass -PtestGateTimeoutMs=0 to
            // open the gate at once. -1 (the default) means use the real timeout.
            val override = (project.findProperty("testGateTimeoutMs") as String?) ?: "-1"
            buildConfigField("long", "GATE_TIMEOUT_MS_OVERRIDE", "${override}L")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildFeatures { compose = true; buildConfig = true }
    packaging {
        resources.excludes += "/META-INF/{AL2.0,LGPL2.1}"
        // Compress the engine's native libraries inside the APK. Stored
        // uncompressed (the default) they make the download about twice as big.
        jniLibs.useLegacyPackaging = true
    }
}


dependencies {
    val gecko = project.property("geckoVersion") as String
    implementation("org.mozilla.geckoview:geckoview:$gecko")

    implementation(platform("androidx.compose:compose-bom:2025.06.01"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.activity:activity-compose:1.10.1")
    implementation("androidx.core:core-ktx:1.16.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.10.2")

    // Plain JVM tests for logic that needs no device (app/src/test).
    testImplementation("junit:junit:4.13.2")
}
