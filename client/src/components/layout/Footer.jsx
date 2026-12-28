import React from 'react';
import { useData } from '../../context/DataContext.jsx';
import Social from '../common/Social.jsx';
import { useWeather } from '../../context/WeatherContext.jsx';

export default function Footer() {
  const { profile: p } = useData();
  const { enabled } = useWeather();
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-copy">
          <span>
            © {new Date().getFullYear()} {p.name}
          </span>
          {enabled && (
            <small className="weather-credits">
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
              , rounded) · City:{' '}
              <a href="https://www.bigdatacloud.com/" target="_blank" rel="noopener noreferrer">
                BigDataCloud
              </a>
            </small>
          )}
        </div>
        <Social />
      </div>
    </footer>
  );
}
