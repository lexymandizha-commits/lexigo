// Pricing model for South Africa (ZAR)

const BASE_FARE = 12;        // base fee
const PER_KM_RATE = 8.5;     // price per km
const MINIMUM_FARE = 25;     // minimum charge

export function calculateFare(distanceMeters: number) {
  if (!distanceMeters || distanceMeters <= 0) return 0;

  const distanceKm = distanceMeters / 1000;

  let total = BASE_FARE + distanceKm * PER_KM_RATE;

  if (total < MINIMUM_FARE) {
    total = MINIMUM_FARE;
  }

  return Number(total.toFixed(2));
}