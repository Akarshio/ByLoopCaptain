package com.byloop.captain.location

import android.content.Intent
import com.facebook.react.HeadlessJsTaskService
import com.facebook.react.bridge.Arguments
import com.facebook.react.jstasks.HeadlessJsTaskConfig

/** Starts a short authenticated JS upload task when a new GPS sample is queued. */
class RideGpsSyncHeadlessService : HeadlessJsTaskService() {
    override fun getTaskConfig(intent: Intent?): HeadlessJsTaskConfig? {
        val rideId = intent?.getStringExtra(RideLocationForegroundService.EXTRA_RIDE_ID)
            ?.trim()
            ?.takeIf { it.isNotEmpty() }
            ?: return null
        val data = Arguments.createMap().apply { putString("rideId", rideId) }
        return HeadlessJsTaskConfig(
            "ByLoopRideGpsSync",
            data,
            30_000,
            true,
        )
    }
}
