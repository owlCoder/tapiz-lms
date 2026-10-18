import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("org.jetbrains.kotlin.plugin.serialization")
    id("com.google.devtools.ksp")
    id("com.google.dagger.hilt.android")
}

// Release signing — loaded from keystore.properties (gitignored, never committed).
// Falls back to no release signing config if the file is absent (e.g. CI without secrets),
// so `assembleDebug` and general dev work never break because of this.
val keystorePropertiesFile = rootProject.file("keystore.properties")
val keystoreProperties = Properties().apply {
    if (keystorePropertiesFile.exists()) {
        keystorePropertiesFile.inputStream().use { load(it) }
    }
}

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
    namespace = "rs.tapizlabs.lms.admin"
    compileSdk = 36

    defaultConfig {
        applicationId = "rs.tapizlabs.lms.admin"
        minSdk = 26
        targetSdk = 36
        versionCode = 10
        versionName = "1.181026-a"

        // Dev API — the backend contracts this app talks to are still being
        // migrated in parallel. Switch to the production URL only when
        // promoting a build to a real release track.
    }

    signingConfigs {
        if (keystorePropertiesFile.exists()) {
            create("release") {
                storeFile = file(keystoreProperties["storeFile"] as String)
                storePassword = keystoreProperties["storePassword"] as String
                keyAlias = keystoreProperties["keyAlias"] as String
                keyPassword = keystoreProperties["keyPassword"] as String
            }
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
            if (keystorePropertiesFile.exists()) {
                signingConfig = signingConfigs.getByName("release")
            }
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
    // Wired into settings/module graph now so it's ready to consume once the
    // backend contracts are migrated — not referenced from Kotlin code yet.
    implementation(project(":sdk-android"))

    val composeBom = platform("androidx.compose:compose-bom:2024.10.01")
    implementation(composeBom)

    // Compose
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.navigation:navigation-compose:2.8.4")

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

    // DataStore for token/preference persistence
    implementation("androidx.datastore:datastore-preferences:1.1.1")

    // Splash screen — a clean brand launch surface instead of the bare app icon.
    implementation("androidx.core:core-splashscreen:1.0.1")

    // Coil image loading
    implementation("io.coil-kt:coil-compose:2.7.0")

    // Frosted-glass blur for the floating bottom nav (same recipe as apps/android).
    implementation("dev.chrisbanes.haze:haze:1.2.2")

    // QR code generation for the upcoming admin TOTP setup screen (dependency
    // added now; no usage wired up in this pass).
    implementation("com.google.zxing:core:3.5.3")

    debugImplementation("androidx.compose.ui:ui-tooling")
    implementation("androidx.compose.ui:ui-tooling-preview")

    testImplementation("junit:junit:4.13.2")
    testImplementation("org.jetbrains.kotlinx:kotlinx-coroutines-test:1.9.0")
}
