import {NativeModules, PermissionsAndroid, Platform} from 'react-native';
import Geolocation from '@react-native-community/geolocation';

// Keep aligned with Backend RIDE_GPS_SAMPLE_INTERVAL_SECONDS (default 15).
export const RIDE_GPS_SAMPLE_INTERVAL_MS = 15_000;

export type RideGpsPoint = {
  latitude: number;
  longitude: number;
  accuracyM: number;
  clientTimestamp: string;
};

export type NativeRideGpsSample = RideGpsPoint & {clientSampleId: string};

type NativeRideTrackingBridge = {
  startTracking(rideId: string): Promise<{started: boolean; rideId: string; foregroundService: boolean}>;
  stopTracking(rideId: string | null): Promise<boolean>;
  getPendingSamples(rideId: string): Promise<NativeRideGpsSample[]>;
  acknowledgeSamples(sampleIds: string[]): Promise<number>;
  getStatus(): Promise<{active: boolean; rideId: string | null; pendingSamples: number}>;
};

const nativeRideTracking = NativeModules.ByLoopRideTracking as NativeRideTrackingBridge | undefined;

export function isNativeRideTrackingAvailable(): boolean {
  return Platform.OS === 'android' && !!nativeRideTracking;
}

export async function startNativeRideTracking(rideId: string): Promise<void> {
  if (Platform.OS !== 'android') return;
  if (!nativeRideTracking) throw new Error('Android Ride foreground tracking is not installed in this build.');
  const result = await nativeRideTracking.startTracking(rideId);
  if (result?.started !== true || result?.rideId !== rideId) {
    throw new Error('Android Ride foreground tracking did not confirm startup.');
  }
}

export async function stopNativeRideTracking(rideId: string): Promise<void> {
  if (Platform.OS !== 'android' || !nativeRideTracking) return;
  await nativeRideTracking.stopTracking(rideId);
}

export async function getPendingNativeRideSamples(rideId: string): Promise<NativeRideGpsSample[]> {
  if (Platform.OS !== 'android' || !nativeRideTracking) return [];
  return nativeRideTracking.getPendingSamples(rideId);
}

export async function acknowledgeNativeRideSamples(sampleIds: string[]): Promise<void> {
  if (Platform.OS !== 'android' || !nativeRideTracking || sampleIds.length === 0) return;
  await nativeRideTracking.acknowledgeSamples(sampleIds);
}

export async function getNativeRideTrackingStatus() {
  if (Platform.OS !== 'android' || !nativeRideTracking) {
    return {active: false, rideId: null, pendingSamples: 0};
  }
  return nativeRideTracking.getStatus();
}


function toRideGpsPoint(position: any): RideGpsPoint {
  return {
    latitude: Number(position.coords.latitude),
    longitude: Number(position.coords.longitude),
    accuracyM: Number(position.coords.accuracy ?? 999),
    clientTimestamp: new Date(position.timestamp ?? Date.now()).toISOString(),
  };
}

export async function requestRideTrackingPermissions(): Promise<{backgroundLocationGranted: boolean}> {
  if (Platform.OS === 'android') {
    const fine = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      {
        title: 'ByLoop Ride location',
        message: 'ByLoop uses your location while a Bike Ride is active to record ride progress and the final GPS check.',
        buttonPositive: 'Continue',
        buttonNegative: 'Not now',
      },
    );
    if (fine !== PermissionsAndroid.RESULTS.GRANTED) {
      throw new Error('Precise location permission is required to record the active Ride.');
    }

    // A location foreground service started while this screen is visible may
    // continue location collection after the app moves to the background. This
    // intentionally avoids requesting unrestricted ACCESS_BACKGROUND_LOCATION.
    // Android 13+ notification permission is requested separately; denial does
    // not fabricate tracking success, but Android still manages the FGS notice.
    if (Number(Platform.Version) >= 33) {
      try {
        await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS, {
          title: 'Active Ride tracking notification',
          message: 'Android displays an active-service notice while ByLoop records location for your Ride. Tracking stops when the Ride ends.',
          buttonPositive: 'Continue',
          buttonNegative: 'Not now',
        });
      } catch {
        // Notification permission denial must not be treated as location denial.
      }
    }
    return {backgroundLocationGranted: isNativeRideTrackingAvailable()};
  }

  if (Platform.OS === 'ios') {
    Geolocation.setRNConfiguration({
      skipPermissionRequests: false,
      authorizationLevel: 'always',
      enableBackgroundLocationUpdates: true,
    });
    await new Promise<void>((resolve, reject) => {
      Geolocation.requestAuthorization(
        () => resolve(),
        (error: any) => reject(new Error(error?.message || 'Location permission was not granted.')),
      );
    });
    // Actual Always authorization and the Location background mode must also be
    // declared in the app's Info.plist and Xcode capabilities.
    return {backgroundLocationGranted: false};
  }

  return {backgroundLocationGranted: false};
}

export function watchRideLocation(
  onPoint: (point: RideGpsPoint) => void,
  onError: (error: Error) => void,
): number {
  Geolocation.setRNConfiguration({
    skipPermissionRequests: false,
    ...(Platform.OS === 'ios'
      ? {authorizationLevel: 'always' as const, enableBackgroundLocationUpdates: true}
      : {locationProvider: 'playServices' as const}),
  });
  return Geolocation.watchPosition(
    position => onPoint(toRideGpsPoint(position)),
    error => onError(new Error(error.message || 'Unable to read Ride location.')),
    {
      enableHighAccuracy: true,
      timeout: 20_000,
      maximumAge: 5_000,
      distanceFilter: 10,
      interval: RIDE_GPS_SAMPLE_INTERVAL_MS,
      fastestInterval: Math.max(5_000, Math.floor(RIDE_GPS_SAMPLE_INTERVAL_MS * 0.66)),
    } as any,
  );
}

export function clearRideLocationWatch(watchId: number): void {
  Geolocation.clearWatch(watchId);
}

export async function getCurrentCoordinates(): Promise<RideGpsPoint> {
  if (Platform.OS === 'android') {
    const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
    if (result !== PermissionsAndroid.RESULTS.GRANTED) throw new Error('Location permission is required to go online.');
  }
  return new Promise((resolve,reject)=>Geolocation.getCurrentPosition(
    position=>resolve(toRideGpsPoint(position)),
    error=>reject(new Error(error.message || 'Unable to read current location.')),
    {enableHighAccuracy:true,timeout:15000,maximumAge:5000},
  ));
}
