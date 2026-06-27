import './App.css';
import './index.css';
import MapView from './components/MapView.tsx';
import MemoryMonitor from './components/MemoryMonitor.tsx';

function App() {
  return (
    <>
      <MapView />
      <MemoryMonitor />
    </>
  )
}

export default App
