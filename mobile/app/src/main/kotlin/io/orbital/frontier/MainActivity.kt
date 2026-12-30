package io.orbital.frontier

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.*
import java.io.ByteArrayInputStream
import java.io.IOException

// Serve only local packaged assets. A secure origin keeps WebGL, fetch and
// persistent saves usable without file URL access or a network server.
class MainActivity : Activity() {
    private lateinit var game: WebView
    private var picker: ValueCallback<Array<Uri>>? = null
    private val host = "appassets.androidplatform.net"

    // Stock debug plays the reviewed production campaign with its real save. QA has
    // its independent app ID and disposable native selector save; its explicit
    // v059 review query intentionally takes precedence over DEBUG. Release stays
    // on the original bare entry. No lab build, network URL, or external intent.
    private val entry = "https://$host/index.html" + when {
        BuildConfig.QA_SESSION -> "?shatteredOrbitPreview=1&artV003=1&caelVisualLab=1&kestrelVisual=1&m13MaterialV002=1&m05ArchiveWalk=1&m13Chart=1" +
            "&choirHop=1&verrinRecoil=1&choirMovement=1&m07ResonanceFx=1&verrinHuman=1&liraVisualLab=1&taroVisualLab=1" +
            "&joraHumanV004=1&escortRelay=1&m09SurveyFlyby=1&m06ShelterWalk=1&m12Dam=1&m12Physical=1&joraVisualLab=1" +
            "&joraQuietExpression=1&qaMissionSelect=1&m17Escape=1&m06CivilianNative=1&m15Community=1&m18Finale=1" +
            "&m18FinaleWalk=1&m16LastGate=1&m02Terrace=1&m10RoverDrive=1&m08Bike=1&m08Hoverbike=1&m12PeacefulFarewell=1" +
            "&m09QuietDiscovery=1&chapterWorlds=1&m02QuietSurvey=1&m07Distribution=1&m18Nonlethal=1&m04GateCalibration=1" +
            "&m05Pursuit=1&m06ResidentRescue=1&m08StationAccess=1&m12TerraceSurvey=1&m15CommunityRecovery=1" +
            "&m03GroundOperations=1&m10EvacFlight=1&m11PrismRelay=1&m11MasswrightResolve=1&m13BinarySurvey=1" +
            "&m16MirrorPursuit=1&m16ChoirEcho=1&m17CoreStabilization=1&m14WorkerRescue=1&m14RelayPulse=1&m15CabinClosure=1&m13NativeCarRace=1"
        BuildConfig.FLAVOR == "preview" -> "?shatteredOrbitPreview=1&m17Escape=1"
        BuildConfig.DEBUG -> "?campaignProfile=production"
        else -> ""
    }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        game = WebView(this)
        setContentView(game)
        with(game.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        }
        game.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView, result: ValueCallback<Array<Uri>>,
                                           params: FileChooserParams): Boolean {
                if (picker != null || view.url != entry) return false
                picker = result
                val pick = Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
                try { startActivityForResult(pick, 7) }
                catch (_: android.content.ActivityNotFoundException) {
                    picker = null
                    return false
                }
                return true
            }
        }
        game.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = true

            override fun shouldInterceptRequest(view: WebView, req: WebResourceRequest): WebResourceResponse {
                val url = req.url
                val path = url.path.orEmpty().removePrefix("/")
                if (url.scheme == "https" && url.host == host && !path.contains("..")) {
                    val type = when (path.substringAfterLast('.')) {
                        "js", "mjs" -> "application/javascript"
                        "css" -> "text/css"
                        "wasm" -> "application/wasm"
                        "html" -> "text/html"
                        "glb" -> "model/gltf-binary"
                        "json" -> "application/json"
                        "png" -> "image/png"
                        "ttf" -> "font/ttf"
                        else -> "application/octet-stream"
                    }
                    try {
                        return WebResourceResponse(type, null, assets.open(path))
                    } catch (_: IOException) { /* Return the same local 404 below. */ }
                }
                return WebResourceResponse("text/plain", "UTF-8", 404, "Missing asset",
                    emptyMap(), ByteArrayInputStream(ByteArray(0)))
            }
        }
        game.loadUrl(entry)
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != 7) return
        val selected = data?.data?.takeIf { resultCode == RESULT_OK && it.scheme == "content" }
        picker?.onReceiveValue(selected?.let { arrayOf(it) })
        picker = null
    }
    override fun onPause() {
        game.evaluateJavascript("window.dispatchEvent(new Event('flightpause'))",null)
        game.onPause()
        super.onPause()
    }
    override fun onResume() { super.onResume(); game.onResume() }
    override fun onDestroy() { picker?.onReceiveValue(null); picker = null; game.destroy(); super.onDestroy() }
}
