/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.view.View
import android.widget.RemoteViews
import androidx.compose.ui.graphics.toArgb
import app.akibrowser.android.AkiApp
import app.akibrowser.android.MainActivity
import app.akibrowser.android.R
import app.akibrowser.android.data.QuickTab
import app.akibrowser.android.ui.siteLook

/**
 * Home-screen widget: clock, date, the current space and its first four
 * quick tabs. Tapping a tile opens that site straight in Aki.
 */
class AkiWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { manager.updateAppWidget(it, build(context)) }
    }

    companion object {
        private val TILES = intArrayOf(R.id.t0, R.id.t1, R.id.t2, R.id.t3)
        private val ICONS = intArrayOf(R.id.i0, R.id.i1, R.id.i2, R.id.i3)
        private val LETTERS = intArrayOf(R.id.l0, R.id.l1, R.id.l2, R.id.l3)
        private val NAMES = intArrayOf(R.id.n0, R.id.n1, R.id.n2, R.id.n3)

        /** Redraws every placed widget, e.g. after quick tabs or the space change. */
        fun refresh(context: Context) {
            val m = AppWidgetManager.getInstance(context)
            val ids = m.getAppWidgetIds(ComponentName(context, AkiWidget::class.java))
            if (ids.isNotEmpty()) ids.forEach { m.updateAppWidget(it, build(context)) }
        }

        private fun drawable(icon: String?): Int = when (icon) {
            "mail" -> R.drawable.wi_mail; "calendar" -> R.drawable.wi_calendar; "code" -> R.drawable.wi_code
            "play" -> R.drawable.wi_play; "message" -> R.drawable.wi_message; "spark" -> R.drawable.wi_spark
            "doc" -> R.drawable.wi_doc; "pin" -> R.drawable.wi_pin; "briefcase" -> R.drawable.wi_briefcase
            else -> 0
        }

        private fun build(context: Context): RemoteViews {
            val app = context.applicationContext as AkiApp
            val space = app.store.currentSpace
            val quick: List<QuickTab> = app.store.quickTabs[space].orEmpty().take(4)
            val v = RemoteViews(context.packageName, R.layout.aki_widget)
            v.setTextViewText(R.id.space, space)

            val open = Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            v.setOnClickPendingIntent(R.id.top, PendingIntent.getActivity(context, 100, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
            val search = Intent(Intent.ACTION_WEB_SEARCH, null, context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            v.setOnClickPendingIntent(R.id.search, PendingIntent.getActivity(context, 101, search, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))

            for (i in 0 until 4) {
                val q = quick.getOrNull(i)
                if (q == null) { v.setViewVisibility(TILES[i], View.INVISIBLE); continue }
                v.setViewVisibility(TILES[i], View.VISIBLE)
                v.setTextViewText(NAMES[i], q.name)
                val look = siteLook(q)
                val res = drawable(look.icon)
                if (res != 0) {
                    v.setImageViewResource(ICONS[i], res)
                    v.setInt(ICONS[i], "setColorFilter", look.tint.toArgb())
                    v.setViewVisibility(ICONS[i], View.VISIBLE)
                    v.setTextViewText(LETTERS[i], "")
                } else {
                    v.setViewVisibility(ICONS[i], View.GONE)
                    v.setTextViewText(LETTERS[i], q.name.take(1).uppercase())
                }
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(q.url), context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                v.setOnClickPendingIntent(TILES[i], PendingIntent.getActivity(context, 200 + i, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
            }
            return v
        }
    }
}
