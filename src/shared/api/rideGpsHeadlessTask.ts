import {AppRegistry} from 'react-native';
import {apiPost} from './client';
import {
  acknowledgeNativeRideSamples,
  getNativeRideTrackingStatus,
  getPendingNativeRideSamples,
  stopNativeRideTracking,
} from './location';

type HeadlessGpsTaskData = {rideId?: string};

/**
 * Uploads encrypted Android service samples while the app UI is backgrounded.
 * Authentication and refresh-token handling stay in the shared API client;
 * no bearer token is copied into Android native code or the GPS queue.
 */
AppRegistry.registerHeadlessTask(
  'ByLoopRideGpsSync',
  () => async (data: HeadlessGpsTaskData) => {
    const rideId = String(data?.rideId ?? '').trim();
    if (!rideId) return;

    const status = await getNativeRideTrackingStatus();
    if (!status.active || status.rideId !== rideId) return;

    const queued = await getPendingNativeRideSamples(rideId);
    for (const sample of queued) {
      const ageMs = Date.now() - new Date(sample.clientTimestamp).getTime();
      if (
        !Number.isFinite(ageMs) ||
        ageMs < 0 ||
        ageMs > 120_000 ||
        !Number.isFinite(sample.accuracyM) ||
        sample.accuracyM <= 0 ||
        sample.accuracyM > 50
      ) {
        await acknowledgeNativeRideSamples([sample.clientSampleId]);
        continue;
      }

      try {
        const result = await apiPost<any>(`/captain/rides/${rideId}/route-samples`, sample);
        if (result?.accepted === true || result?.duplicate === true) {
          await acknowledgeNativeRideSamples([sample.clientSampleId]);
          continue;
        }
        if (result?.reason === 'GPS_SAMPLE_INTERVAL_NOT_REACHED') {
          // Preserve this exact sample ID; a later GPS tick/app resume retries it.
          break;
        }
        // Backend made an explicit quality/state decision; do not retry forever.
        await acknowledgeNativeRideSamples([sample.clientSampleId]);
      } catch (error: any) {
        const code = error?.code;
        if (
          code === 'STALE_GPS_SAMPLE' ||
          code === 'OUT_OF_ORDER_GPS_SAMPLE' ||
          code === 'GPS_SPEED_JUMP_REJECTED'
        ) {
          await acknowledgeNativeRideSamples([sample.clientSampleId]);
          continue;
        }
        if (code === 'RIDE_GPS_NOT_AUTHORIZED') {
          await stopNativeRideTracking(rideId).catch(() => undefined);
          return;
        }
        // Network / server failures keep this and later records in the encrypted
        // queue. The foreground service will wake this task on the next GPS fix.
        break;
      }
    }
  },
);
