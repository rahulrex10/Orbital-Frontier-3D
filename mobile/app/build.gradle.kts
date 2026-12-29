plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}
android {
    namespace = "io.orbital.frontier"
    compileSdk = 35
    buildFeatures {
        buildConfig = true
    }
    defaultConfig {
        applicationId = "io.orbital.frontier"
        minSdk = 26
        targetSdk = 35
        versionCode = 7
        versionName = "0.7.0"
    }
    flavorDimensions += "channel"
    productFlavors {
        create("stock") {
            dimension = "channel"
            applicationId = "io.orbital.frontier"
            resValue("string", "app_name", "Orbital Frontier 3D")
            buildConfigField("String", "START_URL", "\"https://appassets.androidplatform.net/index.html\"")
        }
        create("preview") {
            dimension = "channel"
            applicationId = "io.orbital.frontier.preview"
            versionNameSuffix = "-preview"
            resValue("string", "app_name", "Orbital Frontier Preview")
            buildConfigField("String", "START_URL", "\"https://appassets.androidplatform.net/index.html?shatteredOrbitPreview=1&m17Escape=1\"")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    sourceSets["main"].assets.srcDir("../../game/dist")
}
tasks.named("preBuild") {
    doFirst {
        // The web build ships the meshoptimized pack when present (the game
        // loader prefers it and falls back to the raw GLB) — accept either.
        check(file("../../game/dist/vanguard.glb").isFile && file("../../game/dist/wayfinder.glb").isFile && file("../../game/dist/foundry.glb").isFile && (file("../../game/dist/frontier-opt.glb").isFile || file("../../game/dist/frontier.glb").isFile) && file("../../game/dist/bundle.js").isFile && file("../../game/dist/index.html").isFile) {
            "Build the game bundle with npm run build:game first"
        }
    }
}
