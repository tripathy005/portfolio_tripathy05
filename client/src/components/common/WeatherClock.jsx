import React, { useEffect, useState } from 'react';
import {
  Cloud,
  CloudSun,
  CloudMoon,
  Sun,
  Moon,
  CloudFog,
  CloudRain,
  CloudSnow,
  CloudLightning,
  RefreshCw,
} from 'lucide-react';
import { useWeather } from '../../context/WeatherContext.jsx';

const icons = {
  sun: Sun,
  moon: Moon,
  cloudSun: CloudSun,
  cloudMoon: CloudMoon,
  cloud: Cloud,
  fog: CloudFog,
  rain: CloudRain,
  snow: CloudSnow,
  storm: CloudLightning,
};

const clockFormat = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

export default function WeatherClock() {
  const [now, setNow] = useState(() => new Date());
  const { city, weather, locationStatus, weatherStatus, requestLocation } = useWeather();
  useEffect(() => {
    let timer;
    function tick() {
      setNow(new Date());
      timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 20);
    }
    tick();
    document.addEventListener('visibilitychange', onVisibility);
    function onVisibility() {
      if (document.visibilityState === 'visible') {
        clearTimeout(timer);
        tick();
      }
    }
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);
  const time = clockFormat.format(now);
  const Icon = icons[weather?.icon] || Cloud;
  const place =
    city ||
    (locationStatus === 'loading'
      ? 'Locating…'
      : locationStatus === 'granted'
        ? 'Local weather'
        : 'Local time');
  const loading = locationStatus === 'loading' || weatherStatus === 'loading';
  const canRetry = !weather && !loading && locationStatus !== 'unsupported';
  const retryLabel =
    locationStatus === 'denied'
      ? 'Allow location access in your browser settings, then retry weather'
      : 'Retry local weather';
  return (
    <div className="nav-weather">
      <div className="weather-clock" aria-label="Local time and weather">
        <span className="weather-clock-copy">
          <time dateTime={now.toISOString()}>{time}</time>
          <span className="weather-city" title={place}>
            {place}
          </span>
        </span>
        {canRetry ? (
          <button
            type="button"
            className="weather-reading weather-retry"
            onClick={requestLocation}
            aria-label={retryLabel}
            title={retryLabel}
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>Retry</span>
          </button>
        ) : (
          <span
            className="weather-reading"
            title={
              weather
                ? weather.label + ', ' + weather.temperature + '°C'
                : loading
                  ? 'Loading weather'
                  : 'Weather unavailable'
            }
          >
            <Icon size={17} strokeWidth={1.5} aria-hidden="true" />
            <span
              aria-label={
                weather ? weather.temperature + ' degrees Celsius' : 'Weather unavailable'
              }
            >
              {weather ? weather.temperature + '°' : '—'}
            </span>
          </span>
        )}
      </div>
    </div>
  );
}
