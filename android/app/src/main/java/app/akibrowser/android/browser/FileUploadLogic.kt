/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.browser

// The content type a web file picker should ask Android for. Nothing here
// touches Android, so plain JVM unit tests cover it
// (app/src/test/.../browser/FileUploadLogicTest.kt).

/**
 * The Intent content type and EXTRA_MIME_TYPES for a web file chooser, from the
 * `<input accept="...">` list GeckoView hands to onFilePrompt. Only real MIME
 * types (they contain "/") are kept; a bare extension like ".pdf" can't go in
 * EXTRA_MIME_TYPES, so if nothing usable is left the picker accepts any file
 * rather than silently matching nothing.
 *
 * Returns (type, extraMimeTypes): `type` is the single MIME when exactly one was
 * given, otherwise the any-file wildcard; `extraMimeTypes` is the kept list,
 * empty meaning "any".
 */
fun fileChooserMimeSpec(mimeTypes: Array<out String>?): Pair<String, Array<String>> {
    val mimes = mimeTypes.orEmpty()
        .map { it.trim() }
        .filter { it.contains('/') }
    return when (mimes.size) {
        0 -> "*/*" to emptyArray()
        1 -> mimes[0] to mimes.toTypedArray()
        else -> "*/*" to mimes.toTypedArray()
    }
}
