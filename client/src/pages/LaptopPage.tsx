import { useParams } from 'react-router-dom'

export default function LaptopPage() {
  const { deviceId } = useParams()
  return (
    <div>
      <h2>Laptop {deviceId}</h2>
      <p>Laptop record coming next.</p>
    </div>
  )
}
