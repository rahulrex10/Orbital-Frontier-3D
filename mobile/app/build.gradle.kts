plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}
android {
    namespace = "io.orbital.frontier"
    compileSdk = 35
    defaultConfig {
        applicationId = "io.orbital.frontier"
        minSdk = 26
        targetSdk = 35
        versionCode = 2
        versionName = "0.2"
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    sourceSets["main"].assets.srcDir("../../build/web")
}
tasks.named("preBuild") {
    doFirst {
        check(file("../../build/web/frontier.glb").isFile && file("../../build/web/main.dart.js").isFile) {
            "Build the Flutter web bundle with npm run build first"
        }
    }
}
