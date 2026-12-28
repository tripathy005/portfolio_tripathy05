const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';
const CITY_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

export const WEATHER_REFRESH_MS = 15 * 60 * 1000;

// Share approximate city-level coordinates, never the original GPS precision.
export function approximateCoordinates({ latitude, longitude }) {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    throw Error('Invalid location');
  }
  return {
    latitude: Math.round(latitude * 100) / 100,
    longitude: Math.round(longitude * 100) / 100,
  };
}

async function getJson(base, params, signal, fetcher) {
  const url = new URL(base);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
  const timeout = AbortSignal.timeout(10000);
  const res = await fetcher(url.toString(), {
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (!res.ok) throw Error('Weather service unavailable');
  return res.json();
}

export function weatherCondition(code, isDay) {
  if (code === 0) return { icon: isDay ? 'sun' : 'moon', label: 'Clear sky' };
  if (code === 1 || code === 2)
    return { icon: isDay ? 'cloudSun' : 'cloudMoon', label: 'Partly cloudy' };
  if (code === 3) return { icon: 'cloud', label: 'Overcast' };
  if (code === 45 || code === 48) return { icon: 'fog', label: 'Fog' };
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code))
    return { icon: 'rain', label: 'Rain' };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { icon: 'snow', label: 'Snow' };
  if ([95, 96, 99].includes(code)) return { icon: 'storm', label: 'Thunderstorm' };
  return { icon: 'cloud', label: 'Current weather' };
}

export async function fetchCurrentWeather(coords, signal, fetcher = fetch) {
  const data = await getJson(
    WEATHER_URL,
    {
      ...approximateCoordinates(coords),
      current: 'temperature_2m,weather_code,is_day',
      temperature_unit: 'celsius',
      timezone: 'auto',
    },
    signal,
    fetcher,
  );
  const c = data.current;
  if (
    !Number.isFinite(c?.temperature_2m) ||
    !Number.isInteger(c?.weather_code) ||
    ![0, 1].includes(c?.is_day)
  )
    throw Error('Invalid weather response');
  return {
    temperature: Math.round(c.temperature_2m),
    ...weatherCondition(c.weather_code, c.is_day === 1),
  };
}

export async function fetchCity(coords, signal, fetcher = fetch) {
  const data = await getJson(
    CITY_URL,
    { ...approximateCoordinates(coords), localityLanguage: 'en' },
    signal,
    fetcher,
  );
  const city = [data.city, data.locality, data.principalSubdivision, data.countryName].find(
    (x) => typeof x === 'string' && x.trim(),
  );
  return city?.trim().slice(0, 100) || '';
}
