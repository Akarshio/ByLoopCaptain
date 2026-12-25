export type CaptainTabParamList = {
  Home: undefined;
  Earnings: undefined;
  History: undefined;
  Profile: undefined;
};
export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  MainTabs: undefined;
  IncomingRide: {jobId: string; jobType: "BIKE_RIDE" | "FOOD_DELIVERY"; job: any};
  KycDocuments: undefined;
  BikeDetails: undefined;
  NavigateToPickup: {jobId: string; jobType: "BIKE_RIDE" | "FOOD_DELIVERY"; job: any};
  CaptainOnTrip: {jobId: string; jobType: "BIKE_RIDE" | "FOOD_DELIVERY"; job: any};
  CollectPayment: {jobId: string; jobType: "BIKE_RIDE" | "FOOD_DELIVERY"; job: any};
  RateRider: undefined;
};
