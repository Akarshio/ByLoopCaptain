package com.byloop.captain.location

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.SystemClock
import com.byloop.captain.MainActivity
import com.byloop.captain.R
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.UUID

/**
 * Android foreground location service. It collects GPS evidence only for the
 * single active Bike Ride and stores samples in an app-private bounded queue.
 * It never computes route distance or fare and never transmits auth credentials.
 */
class RideLocationForegroundService : Service(), LocationListener {
    companion object {
        const val ACTION_START = "com.byloop.captain.location.START"
        const val ACTION_STOP = "com.byloop.captain.location.STOP"
        const val EXTRA_RIDE_ID = "ride_id"
        private const val CHANNEL_ID = "byloop_active_ride_location"
        private const val NOTIFICATION_ID = 7312
        private const val SAMPLE_INTERVAL_MS = 15_000L
        private const val MIN_DISTANCE_METERS = 10f
        private const val MAX_ACCURACY_METERS = 50f
        private const val MAX_FIX_AGE_MS = 120_000L
        private const val MAX_FUTURE_SKEW_MS = 15_000L
        private const val PROVIDER_RETRY_INTERVAL_MS = 30_000L
    }

    private var locationManager: LocationManager? = null
    private var registeredProviders: MutableSet<String> = mutableSetOf()
    private var rideId: String? = null
    private var lastAcceptedSampleTime: Long = 0L
    private val retryHandler = Handler(Looper.getMainLooper())
    private val retryLocationUpdates = object : Runnable {
        override fun run() {
            if (rideId.isNullOrBlank()) return
            try {
                beginLocationUpdates()
            } catch (_: SecurityException) {
                updateNotification("Location permission was removed. Open ByLoop to resolve this Ride.")
            }
            retryHandler.postDelayed(this, PROVIDER_RETRY_INTERVAL_MS)
        }
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        locationManager = getSystemService(Context.LOCATION_SERVICE) as LocationManager
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                stopRideTracking(clearStoredSamples = true)
                return START_NOT_STICKY
            }
            ACTION_START -> {
                val requestedRideId = intent.getStringExtra(EXTRA_RIDE_ID)?.trim().orEmpty()
                if (requestedRideId.isBlank()) {
                    stopSelf(startId)
                    return START_NOT_STICKY
                }
                val existingRideId = RideTrackingStore.activeRideId(this)
                if (existingRideId != null && existingRideId != requestedRideId) {
                    stopSelf(startId)
                    return START_NOT_STICKY
                }
                rideId = requestedRideId
                RideTrackingStore.setActiveRideId(this, requestedRideId)
            }
            else -> {
                // START_STICKY may recreate the service after process pressure.
                rideId = RideTrackingStore.activeRideId(this)
                if (rideId.isNullOrBlank()) {
                    stopSelf(startId)
                    return START_NOT_STICKY
                }
            }
        }

        try {
            startAsForeground()
            beginLocationUpdates()
            retryHandler.removeCallbacks(retryLocationUpdates)
            retryHandler.postDelayed(retryLocationUpdates, PROVIDER_RETRY_INTERVAL_MS)
        } catch (error: SecurityException) {
            stopLocationUpdates()
            stopForeground(STOP_FOREGROUND_REMOVE)
            stopSelf(startId)
            return START_NOT_STICKY
        } catch (error: Exception) {
            stopLocationUpdates()
            stopForeground(STOP_FOREGROUND_REMOVE)
            stopSelf(startId)
            return START_NOT_STICKY
        }
        return START_STICKY
    }

    private fun startAsForeground() {
        val notification = buildNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION)
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    private fun beginLocationUpdates() {
        val manager = locationManager ?: return
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED &&
            checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            throw SecurityException("Location permission is not granted")
        }

        lastAcceptedSampleTime = RideTrackingStore.lastSampleTime(this)
        val providers = listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)
        var registered = registeredProviders.isNotEmpty()
        for (provider in providers) {
            try {
                if (!registeredProviders.contains(provider) && manager.isProviderEnabled(provider)) {
                    manager.requestLocationUpdates(provider, SAMPLE_INTERVAL_MS, MIN_DISTANCE_METERS, this, Looper.getMainLooper())
                    registeredProviders.add(provider)
                    registered = true
                }
            } catch (_: IllegalArgumentException) {
                // Provider is unavailable on this device; try the next provider.
            }
        }
        if (!registered) {
            updateNotification("Waiting for device location to become available")
        }
    }

    override fun onLocationChanged(location: Location) {
        val currentRideId = rideId ?: return
        if (RideTrackingStore.activeRideId(this) != currentRideId) return

        val now = System.currentTimeMillis()
        val fixTime = location.time
        if (fixTime <= 0L || fixTime > now + MAX_FUTURE_SKEW_MS || now - fixTime > MAX_FIX_AGE_MS) return
        if (!location.latitude.isFinite() || !location.longitude.isFinite()) return
        if (location.latitude !in -90.0..90.0 || location.longitude !in -180.0..180.0) return
        if (!location.accuracy.isFinite() || location.accuracy <= 0f || location.accuracy > MAX_ACCURACY_METERS) return
        if (fixTime - lastAcceptedSampleTime < SAMPLE_INTERVAL_MS) return
        if (location.elapsedRealtimeNanos > 0L) {
            val fixAgeNanos = SystemClock.elapsedRealtimeNanos() - location.elapsedRealtimeNanos
            if (fixAgeNanos < 0L || fixAgeNanos > MAX_FIX_AGE_MS * 1_000_000L) return
        }

        val sample = JSONObject().apply {
            put("rideId", currentRideId)
            put("clientSampleId", UUID.randomUUID().toString())
            put("clientTimestamp", utcIso(fixTime))
            put("sampleTimeMs", fixTime)
            put("latitude", location.latitude)
            put("longitude", location.longitude)
            put("accuracyM", location.accuracy.toDouble())
            put("provider", location.provider ?: "unknown")
        }

        if (RideTrackingStore.appendSample(this, sample)) {
            lastAcceptedSampleTime = fixTime
            updateNotification("Ride location is being recorded for this active Ride")
            // Wake the React Native Headless JS worker to upload with the existing
            // authenticated API client. Credentials never enter native storage.
            try {
                val syncIntent = Intent(this, RideGpsSyncHeadlessService::class.java).apply {
                    putExtra(EXTRA_RIDE_ID, currentRideId)
                }
                startService(syncIntent)
            } catch (_: Exception) {
                // The encrypted queue remains durable; the app drains it on resume.
            }
        }
    }

    private fun utcIso(timeMillis: Long): String {
        val formatter = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
        formatter.timeZone = TimeZone.getTimeZone("UTC")
        return formatter.format(Date(timeMillis))
    }

    private fun stopLocationUpdates() {
        try { locationManager?.removeUpdates(this) } catch (_: SecurityException) { }
        registeredProviders.clear()
    }

    private fun stopRideTracking(clearStoredSamples: Boolean) {
        retryHandler.removeCallbacks(retryLocationUpdates)
        stopLocationUpdates()
        if (clearStoredSamples) RideTrackingStore.clear(this)
        rideId = null
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onProviderDisabled(provider: String) {
        if (registeredProviders.none { providerName ->
                try { locationManager?.isProviderEnabled(providerName) == true } catch (_: Exception) { false }
            }) {
            updateNotification("Device location is unavailable. Open ByLoop to retry.")
        }
    }

    override fun onProviderEnabled(provider: String) {
        if (rideId != null) {
            try { beginLocationUpdates() } catch (_: SecurityException) { updateNotification("Location permission was removed") }
        }
    }

    override fun onStatusChanged(provider: String?, status: Int, extras: android.os.Bundle?) { }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(CHANNEL_ID, getString(R.string.ride_location_channel_name), NotificationManager.IMPORTANCE_LOW).apply {
                description = getString(R.string.ride_location_channel_description)
                setShowBadge(false)
            }
            (getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(channel)
        }
    }

    private fun buildNotification(text: String = "Ride location is being recorded only during this active Ride"): Notification {
        val launchIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pendingIntent = PendingIntent.getActivity(
            this,
            NOTIFICATION_ID,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0,
        )
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_byloop_location)
                .setContentTitle("ByLoop Captain · Active Ride")
                .setContentText(text)
                .setCategory(Notification.CATEGORY_SERVICE)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setContentIntent(pendingIntent)
                .apply {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE)
                    }
                }
                .build()
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
                .setSmallIcon(R.drawable.ic_stat_byloop_location)
                .setContentTitle("ByLoop Captain · Active Ride")
                .setContentText(text)
                .setOngoing(true)
                .setContentIntent(pendingIntent)
                .build()
        }
    }

    private fun updateNotification(text: String) {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.notify(NOTIFICATION_ID, buildNotification(text))
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        // The foreground service intentionally survives task removal while the
        // active Ride remains open. The user can stop tracking by completing it.
        super.onTaskRemoved(rootIntent)
    }

    override fun onDestroy() {
        retryHandler.removeCallbacks(retryLocationUpdates)
        stopLocationUpdates()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
