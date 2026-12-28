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
  const disabled = locationStatus === 'loading' || locationStatus === 'unsupported';
  return (
    <details className="nav-weather">
      <summary
        className="weather-clock"
        title="Local time and weather details"
        aria-label={
          time +
          ', ' +
          place +
          (weather
            ? ', ' + weather.temperature + ' degrees Celsius, ' + weather.label
            : ', weather unavailable') +
          '. Open details.'
        }
      >
        <span className="weather-clock-copy">
          <time dateTime={now.toISOString()}>{time}</time>
          <span className="weather-city" title={place}>
            {place}
          </span>
        </span>
        <span className="weather-reading" title={weather?.label || 'Weather unavailable'}>
          <Icon size={17} strokeWidth={1.5} aria-hidden="true" />
          <span>{weather ? weather.temperature + '°' : '—'}</span>
        </span>
      </summary>
      <div className="weather-details">
        <p>
          {weather
            ? weather.label + ' · ' + weather.temperature + '°C'
            : locationStatus === 'loading' || weatherStatus === 'loading'
              ? 'Loading local weather…'
              : locationStatus === 'denied'
                ? 'Location access is blocked. Allow it in browser settings to see your local weather.'
                : locationStatus === 'unsupported'
                  ? 'Location is unavailable in this browser.'
                  : 'Local weather is currently unavailable.'}
        </p>
        {!weather && (
          <button
            className="button secondary weather-retry"
            type="button"
            disabled={disabled}
            onClick={requestLocation}
          >
            Enable / refresh weather
          </button>
        )}
        <p className="weather-credits">
          Weather:{' '}
          <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">
            Open-Meteo
          </a>{' '}
          (
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            target="_blank"
            rel="noopener noreferrer"
          >
            CC BY 4.0
          </a>
          , rounded). City:{' '}
          <a href="https://www.bigdatacloud.com/" target="_blank" rel="noopener noreferrer">
            BigDataCloud
          </a>
          .
        </p>
        <p className="weather-credits">
          Approximate location is used only to show weather and is not stored by this portfolio.
        </p>
      </div>
    </details>
  );
}
