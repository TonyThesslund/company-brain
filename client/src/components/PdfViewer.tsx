import { useMemo, useState } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { useKeyedRequest } from '../hooks/useKeyedRequest'
import './PdfViewer.css'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

async function fetchPdf(url: string): Promise<Uint8Array> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`PDF request failed with status ${response.status}`)
  }
  return new Uint8Array(await response.arrayBuffer())
}

interface RenderResult {
  file: object
  pageCount: number
  error: string | null
}

interface PdfViewerProps {
  url: string
}

export default function PdfViewer({ url }: PdfViewerProps) {
  const {
    data: bytes,
    error: fetchError,
    loading,
  } = useKeyedRequest(url, fetchPdf, { fallbackError: 'Could not load the PDF' })
  const file = useMemo(() => (bytes ? { data: bytes } : null), [bytes])

  // Result of rendering, tagged with the file it belongs to so a new URL starts clean.
  const [rendered, setRendered] = useState<RenderResult | null>(null)
  const current = rendered && rendered.file === file ? rendered : null
  const pageCount = current?.pageCount ?? 0
  const error = fetchError ?? current?.error ?? null

  return (
    <div className="pdf-viewer">
      <p>
        <a href={url} target="_blank" rel="noreferrer">
          Open PDF in a new tab
        </a>
      </p>

      {loading && <p>Loading PDF...</p>}
      {error && <p className="error">{error}</p>}

      {file && (
        <Document
          file={file}
          onLoadSuccess={(document) =>
            setRendered({ file, pageCount: document.numPages, error: null })
          }
          onLoadError={(cause: Error) => setRendered({ file, pageCount: 0, error: cause.message })}
          loading={<p>Rendering PDF...</p>}
        >
          {Array.from({ length: pageCount }, (_, index) => (
            <Page key={index} pageNumber={index + 1} width={720} />
          ))}
        </Document>
      )}
    </div>
  )
}
