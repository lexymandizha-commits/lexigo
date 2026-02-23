import * as Location from "expo-location";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";

import { getRoute } from "../services/ors";
import { calculateFare } from "../utils/fare";

export default function HomeScreen() {
  const mapRef = useRef<MapView>(null);
  const slideAnim = useRef(new Animated.Value(200)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const [userLocation, setUserLocation] = useState<any>(null);
  const [points, setPoints] = useState<any[]>([]);
  const [routeCoords, setRouteCoords] = useState<any[]>([]);
  const [distance, setDistance] = useState(0);
  const [eta, setEta] = useState(0);
  const [fare, setFare] = useState(0);

  const [rideState, setRideState] = useState("idle");
  const [driver, setDriver] = useState<any>(null);

  // LIVE GPS
  useEffect(() => {
    (async () => {
      const { status } =
        await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;

      Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 3000,
          distanceInterval: 5,
        },
        (loc) => {
          const coords = {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          };
          setUserLocation(coords);
        }
      );
    })();
  }, []);

  // BUTTON PULSE
  useEffect(() => {
    if (rideState === "searching") {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      );
      loop.start();
      return () => loop.stop();
    }
  }, [rideState]);

  // SHEET SLIDE
  useEffect(() => {
    if (distance > 0) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [distance]);

  // MAP TAP DESTINATION
  const onMapPress = async (e: any) => {
    if (points.length === 0) return; // must set pickup first

    if (points.length === 2) {
      setPoints([]);
      setRouteCoords([]);
      setDistance(0);
      setEta(0);
      setFare(0);
      setRideState("idle");
      slideAnim.setValue(200);
      return;
    }

    const newPoints = [...points, e.nativeEvent.coordinate];
    setPoints(newPoints);

    if (newPoints.length === 2) {
      const route = await getRoute(newPoints);
      if (!route) return;

      setRouteCoords(route.coordinates);
      setDistance(route.distance);
      setEta(route.duration);
      setFare(calculateFare(route.distance));
    }
  };

  // SET PICKUP FROM BUTTON
  const useCurrentLocation = () => {
    if (!userLocation) return;

    setPoints([userLocation]);

    mapRef.current?.animateCamera({
      center: userLocation,
      zoom: 16,
    });
  };

  // RIDE FLOW
  const requestRide = () => {
    if (rideState !== "idle") return;

    setRideState("searching");

    setTimeout(() => {
      const fakeDriver = {
        latitude: points[0].latitude + 0.01,
        longitude: points[0].longitude + 0.01,
      };

      setDriver(fakeDriver);
      setRideState("found");

      setTimeout(() => {
        setRideState("trip");
      }, 3000);
    }, 2500);
  };

  const getButtonText = () => {
    if (rideState === "idle") return "Request Ride";
    if (rideState === "searching") return "Searching Drivers...";
    if (rideState === "found") return "Driver Found";
    return "Trip In Progress";
  };

  if (!userLocation) return null;

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        onPress={onMapPress}
        showsUserLocation
        initialRegion={{
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        {points.map((p, i) => (
          <Marker
            key={i}
            coordinate={p}
            pinColor={i === 0 ? "#0FA958" : "#E53935"}
          />
        ))}

        {driver && <Marker coordinate={driver} pinColor="black" />}

        {routeCoords.length > 0 && (
          <Polyline
            coordinates={routeCoords}
            strokeWidth={5}
            strokeColor="#0FA958"
          />
        )}
      </MapView>

      {/* WORKING PICKUP BUTTON */}
      <Pressable
        style={styles.pickupPill}
        onPress={useCurrentLocation}
      >
        <Text style={styles.pillText}>
          Use current location as pickup
        </Text>
      </Pressable>

      {/* BOTTOM SHEET */}
      {distance > 0 && (
        <Animated.View
          style={[
            styles.sheet,
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          <Text style={styles.brand}>LexiGo</Text>

          <Text style={styles.fare}>
            R{fare.toFixed(2)}
          </Text>

          <Text style={styles.details}>
            {(distance / 1000).toFixed(2)} km • {(eta / 60).toFixed(1)} min
          </Text>

          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <Pressable onPress={requestRide} style={styles.button}>
              <Text style={styles.btnText}>
                {getButtonText()}
              </Text>
            </Pressable>
          </Animated.View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pickupPill: {
    position: "absolute",
    top: 60,
    alignSelf: "center",
    backgroundColor: "#fff",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 25,
    elevation: 6,
  },
  pillText: {
    fontWeight: "600",
    color: "#333",
  },
  sheet: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    backgroundColor: "#ffffffee",
    padding: 25,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    elevation: 15,
  },
  brand: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0FA958",
  },
  fare: {
    fontSize: 32,
    fontWeight: "800",
    color: "#111",
  },
  details: {
    color: "#666",
    marginVertical: 10,
  },
  button: {
    marginTop: 10,
    backgroundColor: "#0FA958",
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center",
  },
  btnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});