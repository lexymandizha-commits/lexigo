const ORS_API_KEY =
  "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjA3ZTBlYWFhYjc3NTQ5ZGM5OGYzZTQzOTllMjc1MWI5IiwiaCI6Im11cm11cjY0In0=";

// ================= ROUTE =================
export async function getRoute(points: any[]) {
  if (!points || points.length < 2) return null;

  const body = {
    coordinates: [
      [points[0].longitude, points[0].latitude],
      [points[1].longitude, points[1].latitude],
    ],
  };

  try {
    const res = await fetch(
      "https://api.openrouteservice.org/v2/directions/driving-car/geojson",
      {
        method: "POST",
        headers: {
          Accept: "application/json, application/geo+json",
          "Content-Type": "application/json",
          Authorization: ORS_API_KEY,
        },
        body: JSON.stringify(body),
      }
    );

    const data = await res.json();

    if (!data?.features?.length) {
      console.log("No route returned");
      return null;
    }

    const coords = data.features[0].geometry.coordinates.map(
      (c: number[]) => ({
        latitude: c[1],
        longitude: c[0],
      })
    );

    const distance =
      data.features[0].properties.summary.distance;

    const duration =
      data.features[0].properties.summary.duration;

    return {
      coordinates: coords,
      distance,
      duration,
    };
  } catch (err) {
    console.log("Route error:", err);
    return null;
  }
}

// ================= SEARCH =================
export async function searchAddress(query: string) {
  if (!query) return [];

  try {
    const res = await fetch(
      `https://api.openrouteservice.org/geocode/search?api_key=${ORS_API_KEY}&text=${encodeURIComponent(
        query
      )}&boundary.country=ZA`
    );

    const data = await res.json();

    if (!data?.features) return [];

    return data.features.map((item: any) => ({
      name: item.properties.label,
      latitude: item.geometry.coordinates[1],
      longitude: item.geometry.coordinates[0],
    }));
  } catch (err) {
    console.log("Search error:", err);
    return [];
  }
}