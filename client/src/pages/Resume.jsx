import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import Navbar from '../components/layout/Navbar.jsx';
import Footer from '../components/layout/Footer.jsx';
import { useData } from '../context/DataContext.jsx';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

// Use a local worker, and avoid needing unsafe-eval or a remote WASM URL.
const PDF_OPTIONS = { useWasm: false, isEvalSupported: false };

function ResumeViewer({ file, downloadUrl }) {
  const container = useRef(null);
  const [width, setWidth] = useState(0);
  const [pages, setPages] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const element = container.current;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.max(1, Math.floor(entry.contentRect.width)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="resume-viewer panel" aria-label="Resume PDF viewer">
      <div className="resume-toolbar">
        <div className="resume-pagination">
          <button
            type="button"
            className="icon-btn"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            <ChevronLeft size={20} />
          </button>
          <span aria-live="polite">
            {pages ? 'Page ' + page + ' of ' + pages : 'Loading pages…'}
          </span>
          <button
            type="button"
            className="icon-btn"
            aria-label="Next page"
            disabled={!pages || page >= pages}
            onClick={() => setPage((p) => p + 1)}
          >
            <ChevronRight size={20} />
          </button>
        </div>
        <a className="button secondary" href={downloadUrl} download>
          <Download size={17} /> Download PDF
        </a>
      </div>
      <div className="resume-document" ref={container}>
        <Document
          file={file}
          options={PDF_OPTIONS}
          suspense={false}
          onLoadSuccess={({ numPages }) => {
            setPages(numPages);
            setPage(1);
          }}
          loading={
            <p className="empty" role="status">
              Loading resume…
            </p>
          }
          error={
            <p className="empty" role="alert">
              The resume could not be displayed. Please try downloading the PDF instead.
            </p>
          }
          noData={<p className="empty">No resume available.</p>}
        >
          {pages > 0 && width > 0 && (
            <Page
              suspense={false}
              pageNumber={page}
              width={Math.min(width, 850)}
              loading={<p className="empty">Loading page…</p>}
            />
          )}
        </Document>
      </div>
    </section>
  );
}

export default function Resume() {
  const { profile } = useData();
  const file = profile.resumeAsset?.url ? '/api/resume' : profile.resumeUrl;
  return (
    <>
      <Navbar />
      <main className="section resume-page">
        <div className="container resume-container">
          <Link to="/" className="back">
            <ArrowLeft size={17} /> Back to home
          </Link>
          <div className="section-title">
            <div>
              <h1>Resume</h1>
              <p>
                {profile.name} · {profile.role}
              </p>
            </div>
          </div>
          {file ? (
            <ResumeViewer key={profile.resumeAsset?.url || file} file={file} downloadUrl={file} />
          ) : (
            <div className="panel empty">
              <p>The resume is not available yet.</p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
