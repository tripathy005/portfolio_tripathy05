import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function projectScreenshots(project) {
  return project.images?.length
    ? project.images.map((x) => x.url)
    : project.image
      ? [project.image]
      : [];
}

export default function ScreenshotCarousel({ images, title, large = false }) {
  const track = useRef(null);
  const [index, setIndex] = useState(0);
  const move = (i) => {
    const target = Math.max(0, Math.min(images.length - 1, i));
    track.current?.scrollTo({
      left: track.current.clientWidth * target,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
    setIndex(target);
  };
  if (!images.length) return null;
  return (
    <div
      className={'screenshots' + (large ? ' screenshots-large' : '')}
      role="region"
      aria-label={title + ' screenshots'}
    >
      <div
        ref={track}
        className="screenshot-track"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            move(index + (e.key === 'ArrowRight' ? 1 : -1));
          }
        }}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.clientWidth) setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {images.map((url, i) => (
          <div className="screenshot-slide" key={url + i}>
            <img
              src={url}
              alt={title + ' screenshot ' + (i + 1)}
              loading="lazy"
              draggable={false}
            />
          </div>
        ))}
      </div>
      {images.length > 1 && (
        <div className="carousel-controls">
          <button
            type="button"
            className="carousel-arrow carousel-prev"
            aria-label="Previous screenshot"
            disabled={index === 0}
            onClick={() => move(index - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <span className="sr-only" aria-live="polite">
            {index + 1} / {images.length}
          </span>
          <button
            type="button"
            className="carousel-arrow carousel-next"
            aria-label="Next screenshot"
            disabled={index >= images.length - 1}
            onClick={() => move(index + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
