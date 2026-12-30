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
        versionCode = 7
        versionName = "0.7.0"
        buildConfigField("boolean", "QA_SESSION", "false")
    }
    flavorDimensions += "channel"
    productFlavors {
        create("stock") {
            dimension = "channel"
            applicationId = "io.orbital.frontier"
            resValue("string", "app_name", "Orbital Frontier 3D")
        }
        create("preview") {
            dimension = "channel"
            applicationId = "io.orbital.frontier.preview"
            versionNameSuffix = "-preview"
            resValue("string", "app_name", "Orbital Frontier Preview")
        }
    }
    buildTypes {
        create("qa") {
            initWith(getByName("debug"))
            matchingFallbacks += listOf("debug")
            applicationIdSuffix = ".qa"
            versionNameSuffix = "-qa"
            buildConfigField("boolean", "QA_SESSION", "true")
        }
    }
    buildFeatures { buildConfig = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    sourceSets["main"].assets.srcDir("../../game/dist")
}
// QA uses the isolated stock.qa package. Preview remains a separate channel.
androidComponents {
    beforeVariants(selector().withBuildType("qa")) { variant ->
        if (variant.productFlavors.any { it.second == "preview" }) variant.enable = false
    }
}
tasks.named("preBuild") {
    doFirst {
        // Native M01 pins raw frontier.glb; optimized templates are optional,
        // never a replacement for the pinned geography asset.
        check(file("../../game/dist/vanguard.glb").isFile && file("../../game/dist/wayfinder.glb").isFile && file("../../game/dist/foundry.glb").isFile && file("../../game/dist/frontier.glb").isFile && file("../../game/dist/bundle.js").isFile && file("../../game/dist/index.html").isFile) {
            "Build the game bundle with npm run build:game first"
        }
    }
}
