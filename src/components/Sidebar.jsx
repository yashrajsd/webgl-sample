import React, { useState } from 'react';
import { Cpu, Play, Activity, Link as LinkIcon, Zap } from 'lucide-react';

export default function Sidebar({ onGenerateDummy, dataStats, isLoading, loadingText, selectedNodeData }) {
  const [nodes, setNodes] = useState(100000);
  const [edges, setEdges] = useState(250000);

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h1><Cpu size={24} color="var(--accent-blue)" /> ECU Nexus</h1>
      </div>
      
      <div className="sidebar-content">
        <div className="control-group">
          <h3>Simulation Generator</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '10px' }}>
            Scale up components to stress test WebGL.
          </p>
          
          <label style={{ fontSize: '0.85rem' }}>ECU Nodes: {nodes.toLocaleString()}</label>
          <input 
            type="range" 
            min="1000" 
            max="1000000" 
            step="1000"
            value={nodes} 
            onChange={(e) => setNodes(Number(e.target.value))} 
            disabled={isLoading}
            style={{ marginBottom: '10px' }}
          />

          <label style={{ fontSize: '0.85rem' }}>Data Buses: {edges.toLocaleString()}</label>
          <input 
            type="range" 
            min="1000" 
            max="2000000" 
            step="5000"
            value={edges} 
            onChange={(e) => setEdges(Number(e.target.value))} 
            disabled={isLoading}
            style={{ marginBottom: '15px' }}
          />

          <button 
            className="btn"
            onClick={() => onGenerateDummy(nodes, edges)}
            disabled={isLoading}
          >
            {isLoading ? <span className="spinner"></span> : <Play size={18} />}
            {isLoading ? 'Processing...' : 'Run Simulation'}
          </button>
        </div>

        {isLoading && (
          <div className="loading-overlay">
            <span className="spinner"></span>
            <p>{loadingText}</p>
          </div>
        )}

        {selectedNodeData && (
          <div className="control-group" style={{ marginTop: 'auto', borderTop: '1px solid var(--border-subtle)', paddingTop: '20px' }}>
            <h3>Selected Module</h3>
            <div style={{ padding: '16px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', border: '1px solid var(--accent-glow)' }}>
              <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#fff', marginBottom: '12px' }}>{selectedNodeData.id}</div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <Activity size={16} color="var(--accent-blue)" />
                <span style={{ fontSize: '0.85rem' }}>Protocol: {selectedNodeData.protocol}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <Zap size={16} color="var(--accent-blue)" />
                <span style={{ fontSize: '0.85rem' }}>Voltage: {selectedNodeData.voltage}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <LinkIcon size={16} color="var(--accent-blue)" />
                <span style={{ fontSize: '0.85rem' }}>Connections: {selectedNodeData.connections}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: selectedNodeData.status === 'Active' ? '#10b981' : (selectedNodeData.status === 'Fault' ? '#ef4444' : '#f59e0b') }}></div>
                <span style={{ fontSize: '0.85rem' }}>Status: {selectedNodeData.status}</span>
              </div>
            </div>
          </div>
        )}

        {dataStats && !isLoading && (
          <div className="control-group">
            <h3>Active Telemetry</h3>
            <div className="stats-panel">
              <div className="stat-item">
                <span className="stat-value">{dataStats.nodes.toLocaleString()}</span>
                <span className="stat-label">Nodes</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">{dataStats.edges.toLocaleString()}</span>
                <span className="stat-label">Edges</span>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', marginTop: '10px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#10b981' }}></div>
              <span style={{ color: 'var(--text-secondary)' }}>Rendering Engine Active</span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
