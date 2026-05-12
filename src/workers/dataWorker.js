self.onmessage = (e) => {
  if (e.data.type === 'GENERATE') {
    const { nodeCount, edgeCount } = e.data;
    generateDummyData(nodeCount, edgeCount);
  }
};

function generateDummyData(nodeCount, edgeCount) {
  self.postMessage({ type: 'PROGRESS', message: 'Allocating memory...' });
  
  const positions = new Float32Array(nodeCount * 3);
  const colors = new Float32Array(nodeCount * 3);
  const metadata = new Array(nodeCount);
  const adjacency = Array.from({length: nodeCount}, () => []);
  
  const protocols = ['CAN-FD', 'LIN', 'FlexRay', 'Ethernet'];
  const statuses = ['Active', 'Active', 'Active', 'Sleep', 'Fault'];
  
  self.postMessage({ type: 'PROGRESS', message: 'Generating ECU clusters...' });
  
  // Create localized network clusters to mimic real-world modules and heavily reduce line overdraw
  const numClusters = Math.max(10, Math.floor(nodeCount / 4000));
  const nodesPerCluster = Math.ceil(nodeCount / numClusters);
  const spacing = 45; // Grid spacing to prevent node overlap

  const clusters = [];
  for (let c = 0; c < numClusters; c++) {
    const gridSize = Math.ceil(Math.sqrt(nodesPerCluster));
    const clusterWidth = gridSize * spacing;
    clusters.push({
      x: (Math.random() - 0.5) * 12000,
      y: (Math.random() - 0.5) * 12000,
      startX: 0,
      startY: 0,
      gridSize: gridSize
    });
    clusters[c].startX = clusters[c].x - clusterWidth / 2;
    clusters[c].startY = clusters[c].y - clusterWidth / 2;
  }

  for (let i = 0; i < nodeCount; i++) {
    const clusterIdx = Math.floor(i / nodesPerCluster);
    const c = clusters[clusterIdx] || clusters[clusters.length - 1]; // safety fallback

    const localIdx = i % nodesPerCluster;
    const gx = localIdx % c.gridSize;
    const gy = Math.floor(localIdx / c.gridSize);

    // Apply circuit-board style grid positioning with tiny jitter to make it slightly organic
    const jitterX = (Math.random() - 0.5) * 6;
    const jitterY = (Math.random() - 0.5) * 6;
    
    positions[i * 3]     = c.startX + gx * spacing + jitterX; // x
    positions[i * 3 + 1] = c.startY + gy * spacing + jitterY; // y
    positions[i * 3 + 2] = 0; // z locked to zero for 2D map
    
    // Assign team colors
    const type = Math.random();
    if (type > 0.8) {
      colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.2; colors[i * 3 + 2] = 0.8;
    } else if (type > 0.4) {
      colors[i * 3] = 0.0; colors[i * 3 + 1] = 0.8; colors[i * 3 + 2] = 1.0;
    } else {
      colors[i * 3] = 0.1; colors[i * 3 + 1] = 0.4; colors[i * 3 + 2] = 1.0;
    }
    // Assign pseudo real-world metadata
    metadata[i] = {
      id: `ECU-${i.toString(16).toUpperCase().padStart(5, '0')}`,
      protocol: protocols[Math.floor(Math.random() * protocols.length)],
      status: statuses[Math.floor(Math.random() * statuses.length)],
      voltage: (Math.random() * 2 + 11).toFixed(1) + 'V',
      connections: 0
    };
  }

  self.postMessage({ type: 'PROGRESS', message: 'Routing data buses...' });
  const linePositions = new Float32Array(edgeCount * 12); // 4 vertices max per edge (2 segments)
  let lPtr = 0;
  
  for (let i = 0; i < edgeCount; i++) {
    const source = Math.floor(Math.random() * nodeCount);
    let target;
    
    // 95% of edges are highly localized to prevent spaghetti overdraw pixel lag
    if (Math.random() > 0.05) {
      const offset = (Math.floor(Math.random() * 400) - 200);
      target = (source + offset + nodeCount) % nodeCount;
    } else {
      // 5% form long-range cross-cluster links
      target = Math.floor(Math.random() * nodeCount);
    }

    // Build extremely fast adjacency graph lookup for main thread
    adjacency[source].push(target);
    adjacency[target].push(source);
    metadata[source].connections++;
    metadata[target].connections++;

    const sx = positions[source * 3];
    const sy = positions[source * 3 + 1];
    const ex = positions[target * 3];
    const ey = positions[target * 3 + 1];

    // Orthogonal routing for circuit board wires
    if (Math.random() > 0.5) {
        // Horizontal then vertical
        linePositions[lPtr++] = sx; linePositions[lPtr++] = sy; linePositions[lPtr++] = 0;
        linePositions[lPtr++] = ex; linePositions[lPtr++] = sy; linePositions[lPtr++] = 0;
        
        linePositions[lPtr++] = ex; linePositions[lPtr++] = sy; linePositions[lPtr++] = 0;
        linePositions[lPtr++] = ex; linePositions[lPtr++] = ey; linePositions[lPtr++] = 0;
    } else {
        // Vertical then horizontal
        linePositions[lPtr++] = sx; linePositions[lPtr++] = sy; linePositions[lPtr++] = 0;
        linePositions[lPtr++] = sx; linePositions[lPtr++] = ey; linePositions[lPtr++] = 0;
        
        linePositions[lPtr++] = sx; linePositions[lPtr++] = ey; linePositions[lPtr++] = 0;
        linePositions[lPtr++] = ex; linePositions[lPtr++] = ey; linePositions[lPtr++] = 0;
    }
  }

  self.postMessage({ type: 'PROGRESS', message: 'Ready' });
  
  self.postMessage({
    type: 'SUCCESS',
    payload: { nodeCount, edgeCount, positions, colors, linePositions, adjacency, metadata }
  }, [positions.buffer, colors.buffer, linePositions.buffer]);
}
