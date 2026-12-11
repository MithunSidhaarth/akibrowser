# GeckoView ships its own consumer rules. Keep the JS bridge used by the welcome page.
-keepclassmembers class app.akibrowser.android.ui.WelcomeBridge {
    @android.webkit.JavascriptInterface <methods>;
}
