package com.byloop.captain.location

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/** App-private, Android-Keystore-encrypted, bounded queue for an active Bike Ride. */
internal object RideTrackingStore {
    private const val PREFS = "byloop_ride_location_v1"
    private const val KEY_ACTIVE_RIDE_ID = "active_ride_id_enc"
    private const val KEY_SAMPLES = "pending_samples_enc"
    private const val KEY_LAST_SAMPLE_TIME = "last_sample_time"
    private const val KEY_ALIAS = "byloop_ride_location_aes_v1"
    const val MAX_PENDING_SAMPLES = 1200 // 5 hours at the documented 15-second interval.

    private val lock = Any()

    private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun activeRideId(context: Context): String? = synchronized(lock) {
        val raw = prefs(context).getString(KEY_ACTIVE_RIDE_ID, null) ?: return null
        try { decrypt(raw) } catch (_: Exception) {
            clear(context)
            null
        }
    }

    fun setActiveRideId(context: Context, rideId: String) {
        synchronized(lock) {
            prefs(context).edit().putString(KEY_ACTIVE_RIDE_ID, encrypt(rideId)).apply()
        }
    }

    fun lastSampleTime(context: Context): Long = prefs(context).getLong(KEY_LAST_SAMPLE_TIME, 0L)

    fun appendSample(context: Context, sample: JSONObject): Boolean = synchronized(lock) {
        val currentRideId = activeRideId(context) ?: return false
        if (sample.optString("rideId") != currentRideId) return false
        val sampleTime = sample.optLong("sampleTimeMs", 0L)
        val lastTime = lastSampleTime(context)
        if (sampleTime <= 0L || sampleTime <= lastTime) return false

        val stored = readJsonArray(context)
        stored.put(sample)
        val bounded = JSONArray()
        val start = (stored.length() - MAX_PENDING_SAMPLES).coerceAtLeast(0)
        for (index in start until stored.length()) bounded.put(stored.getJSONObject(index))

        prefs(context).edit()
            .putString(KEY_SAMPLES, encrypt(bounded.toString()))
            .putLong(KEY_LAST_SAMPLE_TIME, sampleTime)
            .apply()
        true
    }

    fun pendingSamples(context: Context): JSONArray = synchronized(lock) { readJsonArray(context) }

    fun acknowledge(context: Context, sampleIds: Set<String>): Int = synchronized(lock) {
        if (sampleIds.isEmpty()) return 0
        val old = readJsonArray(context)
        val kept = JSONArray()
        var removed = 0
        for (index in 0 until old.length()) {
            val item = old.optJSONObject(index) ?: continue
            if (sampleIds.contains(item.optString("clientSampleId"))) removed++ else kept.put(item)
        }
        prefs(context).edit().putString(KEY_SAMPLES, encrypt(kept.toString())).apply()
        removed
    }

    fun clear(context: Context) {
        synchronized(lock) {
            prefs(context).edit()
                .remove(KEY_ACTIVE_RIDE_ID)
                .remove(KEY_SAMPLES)
                .remove(KEY_LAST_SAMPLE_TIME)
                .apply()
        }
    }

    private fun readJsonArray(context: Context): JSONArray {
        val encrypted = prefs(context).getString(KEY_SAMPLES, null) ?: return JSONArray()
        return try { JSONArray(decrypt(encrypted)) } catch (_: Exception) { JSONArray() }
    }

    private fun secretKey(): SecretKey {
        val keyStore = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        val existing = keyStore.getKey(KEY_ALIAS, null) as? SecretKey
        if (existing != null) return existing
        val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        generator.init(
            KeyGenParameterSpec.Builder(
                KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT,
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setRandomizedEncryptionRequired(true)
                .build(),
        )
        return generator.generateKey()
    }

    private fun encrypt(value: String): String {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, secretKey())
        val encrypted = cipher.doFinal(value.toByteArray(Charsets.UTF_8))
        val iv = Base64.encodeToString(cipher.iv, Base64.NO_WRAP)
        val body = Base64.encodeToString(encrypted, Base64.NO_WRAP)
        return "$iv:$body"
    }

    private fun decrypt(value: String): String {
        val parts = value.split(':', limit = 2)
        require(parts.size == 2) { "Invalid encrypted Ride location record" }
        val iv = Base64.decode(parts[0], Base64.NO_WRAP)
        val body = Base64.decode(parts[1], Base64.NO_WRAP)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, secretKey(), GCMParameterSpec(128, iv))
        return String(cipher.doFinal(body), Charsets.UTF_8)
    }
}
