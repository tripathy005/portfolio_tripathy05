import test from 'node:test';
import assert from 'node:assert/strict';
import {
  approximateCoordinates,
  fetchCurrentWeather,
  fetchCity,
  weatherCondition,
} from '../src/services/weather.js';

const coords = { latitude: 20.296123, longitude: 85.824567 };

test('only approximate coordinates are sent to weather and city services', async () => {
  const seen = [];
  const mock = async (url, options) => {
    seen.push({ url: new URL(url), options });
    return {
      ok: true,
      json: async () =>
        url.includes('open-meteo')
          ? { current: { temperature_2m: 26.4, weather_code: 2, is_day: 1 } }
          : { city: 'Bhubaneswar', locality: 'Locality' },
    };
  };
  assert.deepEqual(approximateCoordinates(coords), { latitude: 20.3, longitude: 85.82 });
  assert.deepEqual(await fetchCurrentWeather(coords, undefined, mock), {
    temperature: 26,
    icon: 'cloudSun',
    label: 'Partly cloudy',
  });
  assert.equal(await fetchCity(coords, undefined, mock), 'Bhubaneswar');
  for (const { url, options } of seen) {
    assert.equal(url.searchParams.get('latitude'), '20.3');
    assert.equal(url.searchParams.get('longitude'), '85.82');
    assert.equal(options.credentials, 'omit');
  }
});

test('weather conditions include nighttime and precipitation', () => {
  assert.equal(weatherCondition(0, false).icon, 'moon');
  assert.equal(weatherCondition(2, false).icon, 'cloudMoon');
  assert.equal(weatherCondition(61, true).icon, 'rain');
  assert.equal(weatherCondition(95, true).icon, 'storm');
});

test('invalid locations and responses are rejected', async () => {
  assert.throws(() => approximateCoordinates({ latitude: 100, longitude: 0 }));
  await assert.rejects(fetchCurrentWeather(coords, undefined, async () => ({ ok: false })));
  await assert.rejects(
    fetchCurrentWeather(coords, undefined, async () => ({
      ok: true,
      json: async () => ({ current: {} }),
    })),
  );
  assert.equal(
    await fetchCity(coords, undefined, async () => ({
      ok: true,
      json: async () => ({ locality: 'Locality' }),
    })),
    'Locality',
  );
});
