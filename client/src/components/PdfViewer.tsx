import { useEffect, useMemo, useState } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import './PdfViewer.css'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

interface PdfViewerProps {
  url: string
}

export default function PdfViewer({ url }: PdfViewerProps) {
  const [bytes, setBytes] = useState<Uint8Array | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    setBytes(null)
    setPageCount(0)

    fetch(url)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`PDF request failed with status ${response.status}`)
        }
        return response.arrayBuffer()
      })
      .then((buffer) => {
        if (!cancelled) setBytes(new Uint8Array(buffer))
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setError(cause instanceof Error ? cause.message : 'Could not load the PDF')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [url])

  const file = useMemo(() => (bytes ? { data: bytes } : null), [bytes])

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
          onLoadSuccess={(document) => setPageCount(document.numPages)}
          onLoadError={(cause: Error) => setError(cause.message)}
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
