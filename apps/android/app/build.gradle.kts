import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("org.jetbrains.kotlin.plugin.serialization")
    id("com.google.devtools.ksp")
    id("com.google.dagger.hilt.android")
}

val keystoreProps = Properties().also { props ->
    val f = rootProject.file("keystore.properties")
    if (f.exists()) props.load(f.inputStream())
}

/**
 * API base URL.
 *
 * The app is still in Google's *closed testing* track (not yet approved for public
 * listing), so builds deliberately target the dev API — that is the correct endpoint for
 * the current stage, not an oversight. Once the app is approved and promoted to the
 * Debug builds use dev; release builds use production, and the release guard refuses to
 * produce a signed release against
 * anything else.
 *
 * Override per-invocation when needed:
 *     ./gradlew :app:installDebug -PapiBaseUrl=https://<other>/api/
 */
val PROD_API_BASE_URL = "https://api.tapiz.site/api/"
val DEV_API_BASE_URL = "https://tapiz-rest-api-git-dev-danijel-jovanovis-projects.vercel.app/api/"

val apiBaseUrlOverride: String? = findProperty("apiBaseUrl") as String?
val allowNonProductionRelease = (findProperty("allowNonProductionRelease") as String?)?.toBoolean() == true
val debugApiBaseUrl = apiBaseUrlOverride ?: DEV_API_BASE_URL
val releaseApiBaseUrl = apiBaseUrlOverride ?: PROD_API_BASE_URL

gradle.taskGraph.whenReady {
    val buildsRelease = allTasks.any { it.project == project && it.name.contains("Release") }
    if (buildsRelease && !allowNonProductionRelease && releaseApiBaseUrl != PROD_API_BASE_URL) {
        throw GradleException(
            "Release builds must target $PROD_API_BASE_URL. " +
                "For a controlled QA build, add -PallowNonProductionRelease=true.",
        )
    }
}

android {
    namespace = "rs.tapizlabs.lms"
    compileSdk = 36

    defaultConfig {
        applicationId = "rs.tapizlabs.lms"
        minSdk = 26
        targetSdk = 36
        versionCode = 38
        // Versioning scheme: major is always 1, followed by build date DDMMYY,
        // plus a platform suffix — "-a" for Android, "-w" for web — e.g.
        // "1.120726-a" for 2026-07-12. An optional ".N" same-day build counter
        // is added for a same-day re-release, e.g. "1.120726.1-a". versionCode
        // still increments normally (Play Store requires a monotonically
        // increasing integer regardless of versionName format).
        versionName = "1.090826-a"

    }

    signingConfigs {
        create("release") {
            storeFile = file(keystoreProps["storeFile"] as String)
            storePassword = keystoreProps["storePassword"] as String
            keyAlias = keystoreProps["keyAlias"] as String
            keyPassword = keystoreProps["keyPassword"] as String
        }
    }

    buildTypes {
        debug {
            isMinifyEnabled = false
            buildConfigField("String", "API_BASE_URL", "\"$debugApiBaseUrl\"")
        }
        release {
            isMinifyEnabled = true
            buildConfigField("String", "API_BASE_URL", "\"$releaseApiBaseUrl\"")
            isShrinkResources = true
            signingConfig = signingConfigs.getByName("release")
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation(project(":sdk-android"))

    val composeBom = platform("androidx.compose:compose-bom:2025.06.01")
    implementation(composeBom)

    // Compose
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.activity:activity-compose:1.10.1")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.navigation:navigation-compose:2.8.9")
    // Selective iOS-style backdrop blur for pinned headers and bottom chrome.
    implementation("dev.chrisbanes.haze:haze:1.2.2")

    // Hilt DI
    implementation("com.google.dagger:hilt-android:2.52")
    ksp("com.google.dagger:hilt-compiler:2.52")
    implementation("androidx.hilt:hilt-navigation-compose:1.2.0")

    // Networking — Retrofit + OkHttp + kotlinx.serialization
    implementation("com.squareup.retrofit2:retrofit:2.11.0")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("com.squareup.okhttp3:logging-interceptor:4.12.0")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.7.3")
    implementation("com.jakewharton.retrofit:retrofit2-kotlinx-serialization-converter:1.0.0")

    // DataStore for token persistence
    implementation("androidx.datastore:datastore-preferences:1.1.1")

    // Splash screen — a clean brand launch surface instead of the bare app icon.
    implementation("androidx.core:core-splashscreen:1.0.1")

    // App-lock: biometric (fingerprint/face) gate, layered with a PIN fallback.
    implementation("androidx.biometric:biometric:1.1.0")
    implementation("androidx.fragment:fragment-ktx:1.8.5")

    // Coil image loading
    implementation("io.coil-kt:coil-compose:2.7.0")

    // CameraX + ML Kit barcode (QR check-in)
    implementation("androidx.camera:camera-camera2:1.4.0")
    implementation("androidx.camera:camera-lifecycle:1.4.0")
    implementation("androidx.camera:camera-view:1.4.0")
    implementation("com.google.mlkit:barcode-scanning:17.3.0")
    // ZXing core — client-side QR *encoding* for the student's personal "Moj QR" code
    // (ML Kit above only scans; the backend token endpoint returns a string, not an image)
    implementation("com.google.zxing:core:3.5.3")

    debugImplementation("androidx.compose.ui:ui-tooling")
    implementation("androidx.compose.ui:ui-tooling-preview")

    testImplementation("junit:junit:4.13.2")
    testImplementation("com.squareup.okhttp3:mockwebserver:4.12.0")
    testImplementation("org.jetbrains.kotlinx:kotlinx-coroutines-test:1.9.0")
}
