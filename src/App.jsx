import { useState, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import Sidebar from './components/Sidebar';
import NetworkInstanced from './components/NetworkInstanced';
import './App.css'; 

function App() {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  
  const workerRef = useRef(null);

  useEffect(() => {
    // Initialize Web Worker
    workerRef.current = new Worker(new URL('./workers/dataWorker.js', import.meta.url), { type: 'module' });
    
    workerRef.current.onmessage = (e) => {
      if (e.data.type === 'SUCCESS') {
        setData(e.data.payload);
        setIsLoading(false);
        setSelectedNodeId(null);
      } else if (e.data.type === 'PROGRESS') {
        setLoadingText(e.data.message);
      } else if (e.data.type === 'ERROR') {
        console.error(e.data.message);
        setIsLoading(false);
        setLoadingText('Error loading data');
      }
    };

    return () => {
      workerRef.current?.terminate();
    };
  }, []);

  const handleGenerateDummy = (nodeCount, edgeCount) => {
    setIsLoading(true);
    setLoadingText('Generating massive simulation data...');
    workerRef.current.postMessage({
      type: 'GENERATE',
      nodeCount,
      edgeCount
    });
  };

  return (
    <div className="app-container">
      <div className="layer-bg"></div>
      
      <Sidebar 
        onGenerateDummy={handleGenerateDummy} 
        dataStats={data ? { nodes: data.nodeCount, edges: data.edgeCount } : null}
        isLoading={isLoading}
        loadingText={loadingText}
        selectedNodeData={data && selectedNodeId !== null ? data.metadata[selectedNodeId] : null}
      />

      <main className="canvas-container">
        {data ? (
          <Canvas camera={{ position: [0, 0, 500], fov: 60, near: 1, far: 50000 }}>
            <color attach="background" args={['#0f1115']} />
            <ambientLight intensity={0.5} />
            <pointLight position={[1000, 1000, 1000]} intensity={0.8} />
            <NetworkInstanced data={data} selectedNodeId={selectedNodeId} onSelectNode={setSelectedNodeId} />
          </Canvas>
        ) : (
          <div className="empty-state">
            <div className="empty-state-content glass-panel">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--accent-blue)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{marginBottom: 20}}>
                <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                <polyline points="2 17 12 22 22 17"></polyline>
                <polyline points="2 12 12 17 22 12"></polyline>
              </svg>
              <h2>ECU Data Bus Visualizer</h2>
              <p>Load a real JSON dataset or generate a dummy universe to begin.</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
