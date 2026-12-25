package com.byloop.captain.location

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.location.LocationManager
import android.os.Build
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import org.json.JSONArray

class RideTrackingModule(private val reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
    override fun getName(): String = "ByLoopRideTracking"

    @ReactMethod
    fun startTracking(rideId: String, promise: Promise) {
        try {
            val cleanRideId = rideId.trim()
            if (cleanRideId.isEmpty() || cleanRideId.length > 128) {
                promise.reject("INVALID_RIDE_ID", "A valid active Ride ID is required.")
                return
            }
            val fineGranted = reactContext.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            val coarseGranted = reactContext.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
            if (!fineGranted && !coarseGranted) {
                promise.reject("LOCATION_PERMISSION_REQUIRED", "Allow location permission before starting active Ride tracking.")
                return
            }

            val locationManager = reactContext.getSystemService(android.content.Context.LOCATION_SERVICE) as LocationManager
            val locationEnabled = try {
                locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER) ||
                    locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)
            } catch (_: SecurityException) {
                false
            }
            if (!locationEnabled) {
                promise.reject("LOCATION_SERVICES_DISABLED", "Turn on device Location before starting Bike Ride tracking.")
                return
            }

            val existingRideId = RideTrackingStore.activeRideId(reactContext)
            if (existingRideId != null && existingRideId != cleanRideId) {
                promise.reject("ANOTHER_RIDE_TRACKING_ACTIVE", "Another Ride is already being tracked on this device. Reconcile the active Ride before starting another tracker.")
                return
            }

            val intent = Intent(reactContext, RideLocationForegroundService::class.java).apply {
                action = RideLocationForegroundService.ACTION_START
                putExtra(RideLocationForegroundService.EXTRA_RIDE_ID, cleanRideId)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) reactContext.startForegroundService(intent) else reactContext.startService(intent)
            promise.resolve(Arguments.createMap().apply {
                putBoolean("started", true)
                putString("rideId", cleanRideId)
                putBoolean("foregroundService", true)
            })
        } catch (error: Exception) {
            promise.reject("RIDE_TRACKING_START_FAILED", error.message, error)
        }
    }

    @ReactMethod
    fun stopTracking(rideId: String?, promise: Promise) {
        try {
            val activeRideId = RideTrackingStore.activeRideId(reactContext)
            if (activeRideId != null && !rideId.isNullOrBlank() && activeRideId != rideId) {
                promise.reject("RIDE_TRACKING_ID_MISMATCH", "The requested Ride does not match the locally tracked Ride.")
                return
            }
            val intent = Intent(reactContext, RideLocationForegroundService::class.java).apply {
                action = RideLocationForegroundService.ACTION_STOP
            }
            try { reactContext.startService(intent) } catch (_: Exception) { }
            reactContext.stopService(Intent(reactContext, RideLocationForegroundService::class.java))
            RideTrackingStore.clear(reactContext)
            promise.resolve(true)
        } catch (error: Exception) {
            promise.reject("RIDE_TRACKING_STOP_FAILED", error.message, error)
        }
    }

    @ReactMethod
    fun getPendingSamples(rideId: String, promise: Promise) {
        try {
            val activeRideId = RideTrackingStore.activeRideId(reactContext)
            if (activeRideId != rideId) {
                promise.resolve(Arguments.createArray())
                return
            }
            val stored: JSONArray = RideTrackingStore.pendingSamples(reactContext)
            val output = Arguments.createArray()
            for (index in 0 until stored.length()) {
                val sample = stored.optJSONObject(index) ?: continue
                if (sample.optString("rideId") != rideId) continue
                val map = Arguments.createMap().apply {
                    putString("clientSampleId", sample.optString("clientSampleId"))
                    putString("clientTimestamp", sample.optString("clientTimestamp"))
                    putDouble("latitude", sample.optDouble("latitude"))
                    putDouble("longitude", sample.optDouble("longitude"))
                    putDouble("accuracyM", sample.optDouble("accuracyM"))
                }
                output.pushMap(map)
            }
            promise.resolve(output)
        } catch (error: Exception) {
            promise.reject("RIDE_TRACKING_QUEUE_READ_FAILED", error.message, error)
        }
    }

    @ReactMethod
    fun acknowledgeSamples(sampleIds: ReadableArray, promise: Promise) {
        try {
            val ids = mutableSetOf<String>()
            for (index in 0 until sampleIds.size()) {
                val id = sampleIds.getString(index)?.trim().orEmpty()
                if (id.isNotEmpty()) ids.add(id)
            }
            promise.resolve(RideTrackingStore.acknowledge(reactContext, ids))
        } catch (error: Exception) {
            promise.reject("RIDE_TRACKING_QUEUE_ACK_FAILED", error.message, error)
        }
    }

    @ReactMethod
    fun getStatus(promise: Promise) {
        try {
            val rideId = RideTrackingStore.activeRideId(reactContext)
            val count = RideTrackingStore.pendingSamples(reactContext).length()
            promise.resolve(Arguments.createMap().apply {
                putBoolean("active", !rideId.isNullOrBlank())
                if (rideId.isNullOrBlank()) putNull("rideId") else putString("rideId", rideId)
                putInt("pendingSamples", count)
            })
        } catch (error: Exception) {
            promise.reject("RIDE_TRACKING_STATUS_FAILED", error.message, error)
        }
    }
}
