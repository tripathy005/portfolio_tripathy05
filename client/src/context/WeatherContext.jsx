import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import useDesktopViewport, { weatherEnabled } from '../hooks/useDesktopViewport.js';
import {
  approximateCoordinates,
  fetchCurrentWeather,
  fetchCity,
  WEATHER_REFRESH_MS,
} from '../services/weather.js';

const WeatherContext = createContext(null);
export const useWeather = () => useContext(WeatherContext);

export default function WeatherProvider({ children }) {
  const { pathname } = useLocation();
  const desktop = useDesktopViewport();
  const enabled = weatherEnabled(desktop, pathname);
  const active = useRef(false);
  const generation = useRef(0);
  const requested = useRef(false);
  const pending = useRef(false);
  const [coords, setCoords] = useState(null);
  const [city, setCity] = useState('');
  const [weather, setWeather] = useState(null);
  const [locationStatus, setLocationStatus] = useState('idle');
  const [weatherStatus, setWeatherStatus] = useState('idle');

  function requestLocation() {
    if (!active.current || pending.current) return;
    requested.current = true;
    if (!navigator.geolocation) {
      setLocationStatus('unsupported');
      return;
    }
    pending.current = true;
    const requestId = ++generation.current;
    setLocationStatus('loading');
    navigator.geolocation.getCurrentPosition(
      ({ coords: position }) => {
        if (!active.current || requestId !== generation.current) return;
        pending.current = false;
        try {
          setCoords(approximateCoordinates(position));
          setLocationStatus('granted');
        } catch {
          setLocationStatus('unavailable');
        }
      },
      (error) => {
        if (!active.current || requestId !== generation.current) return;
        pending.current = false;
        setCoords(null);
        setWeather(null);
        setWeatherStatus('idle');
        setCity('');
        setLocationStatus(error.code === 1 ? 'denied' : 'unavailable');
      },
      { enableHighAccuracy: false, maximumAge: 5 * 60 * 1000, timeout: 10000 },
    );
  }

  // Only desktop public pages start geolocation. Disabling the feature invalidates
  // pending browser callbacks, clears memory and triggers fetch/interval cleanup.
  useEffect(() => {
    active.current = enabled;
    if (!enabled) {
      setCoords(null);
      setCity('');
      setWeather(null);
      setLocationStatus('idle');
      setWeatherStatus('idle');
      return;
    }
    if (!requested.current) requestLocation();
    return () => {
      active.current = false;
      generation.current += 1;
      requested.current = false;
      pending.current = false;
    };
  }, [enabled]);

  // Stop updating weather if the visitor revokes permission.
  useEffect(() => {
    if (!enabled || !navigator.permissions?.query) return;
    let active = true;
    let permission;
    const changed = () => {
      if (permission.state !== 'granted') {
        setCoords(null);
        setCity('');
        setWeather(null);
        setWeatherStatus('idle');
        setLocationStatus(permission.state === 'denied' ? 'denied' : 'idle');
      }
    };
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((result) => {
        if (!active) return;
        permission = result;
        permission.addEventListener('change', changed);
        if (permission.state === 'denied') changed();
      })
      .catch(() => {});
    return () => {
      active = false;
      permission?.removeEventListener('change', changed);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !coords) return;
    const controller = new AbortController();
    setCity('');
    fetchCity(coords, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setCity(value);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [enabled, coords]);

  useEffect(() => {
    if (!enabled || !coords) return;
    const controller = new AbortController();
    let inFlight = false;
    async function update() {
      if (inFlight) return;
      inFlight = true;
      setWeatherStatus('loading');
      try {
        const value = await fetchCurrentWeather(coords, controller.signal);
        if (!controller.signal.aborted) {
          setWeather(value);
          setWeatherStatus('ready');
        }
      } catch {
        if (!controller.signal.aborted) {
          setWeather(null);
          setWeatherStatus('unavailable');
        }
      } finally {
        inFlight = false;
      }
    }
    update();
    const interval = setInterval(update, WEATHER_REFRESH_MS);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [enabled, coords]);

  return (
    <WeatherContext.Provider
      value={{ enabled, city, weather, locationStatus, weatherStatus, requestLocation }}
    >
      {children}
    </WeatherContext.Provider>
  );
}
