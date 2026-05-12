import React, { useRef, useMemo, useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from '@react-three/drei';

export default function NetworkInstanced({ data, selectedNodeId, onSelectNode }) {
  const meshRef = useRef();
  const lineRef = useRef();
  const lineMatRef = useRef();
  const highlightMatRef = useRef();
  const controlsRef = useRef();
  const { camera } = useThree();

  const [isolatedNodeId, setIsolatedNodeId] = useState(null);

  const nodeGeometry = useMemo(() => new THREE.CircleGeometry(6, 8), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Update nodes visually based on selection
  useEffect(() => {
    if (!meshRef.current || !data) return;

    const isSelected = selectedNodeId !== null;
    const adjSet = isSelected && selectedNodeId !== undefined ? new Set(data.adjacency[selectedNodeId]) : null;

    const isIso = isolatedNodeId !== null;
    const isoAdjSet = isIso ? new Set(data.adjacency[isolatedNodeId]) : null;

    for (let i = 0; i < data.nodeCount; i++) {
      let r = data.colors[i * 3];
      let g = data.colors[i * 3 + 1];
      let b = data.colors[i * 3 + 2];

      let scale = 1.0;

      if (isSelected) {
        if (i === selectedNodeId) {
          scale = 3.0; // Glow selected bigger
          r = 1.0; g = 1.0; b = 1.0; // Pure white
        } else if (adjSet && adjSet.has(i)) {
          scale = 2.0; // Highlight neighbours
        } else {
          // Dim background severely
          r *= 0.15; g *= 0.15; b *= 0.15;
        }
      }

      if (isIso) {
        if (i !== isolatedNodeId && !isoAdjSet.has(i)) {
            scale = 0.0; // Completely hide unrelated nodes in isolation view
        } else if (scale === 1.0) {
            scale = 2.0; // Make remaining isolated nodes slightly bigger so they are visible
        }
      }

      dummy.position.set(data.positions[i * 3], data.positions[i * 3 + 1], 0);
      dummy.scale.set(scale, scale, 1);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);

      meshRef.current.setColorAt(i, new THREE.Color(r, g, b));
    }

    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  }, [data, dummy, selectedNodeId, isolatedNodeId]);

  // Edges geometry (Background full web)
  const lineGeometry = useMemo(() => {
    if (!data) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(data.linePositions, 3));
    return geo;
  }, [data]);

  // Active Glow Geometry (Foreground web)
  const highlightEdgesGeo = useMemo(() => {
    if (selectedNodeId === null || selectedNodeId === undefined || !data) return null;
    const adj = data.adjacency[selectedNodeId];
    if (!adj || adj.length === 0) return null;

    const points = new Float32Array(adj.length * 12); // 4 vertices per edge
    let ptr = 0;
    const px = data.positions;

    for (let i = 0; i < adj.length; i++) {
      const tgt = adj[i];
      const sx = px[selectedNodeId * 3];
      const sy = px[selectedNodeId * 3 + 1];
      const ex = px[tgt * 3];
      const ey = px[tgt * 3 + 1];

      // Draw orthogonal highlight lines (Vertical then horizontal, deterministic)
      // Segment 1 (Vertical)
      points[ptr++] = sx; points[ptr++] = sy; points[ptr++] = 10;
      points[ptr++] = sx; points[ptr++] = ey; points[ptr++] = 10;
      
      // Segment 2 (Horizontal)
      points[ptr++] = sx; points[ptr++] = ey; points[ptr++] = 10;
      points[ptr++] = ex; points[ptr++] = ey; points[ptr++] = 10;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(points, 3));
    return geo;
  }, [selectedNodeId, data]);

  // Anti-Lag Zoom overdraw fix & LOD Optimization
  useFrame((state) => {
    // True distance to the 2D plane (since we use top-down view, z acts as the "zoom" magnitude)
    const trueDist = Math.abs(camera.position.z);

    // Zoom and pan towards isolated node
    if (isolatedNodeId !== null && data && controlsRef.current) {
       const tx = data.positions[isolatedNodeId * 3];
       const ty = data.positions[isolatedNodeId * 3 + 1];
       
       camera.position.x = THREE.MathUtils.lerp(camera.position.x, tx, 0.06);
       camera.position.y = THREE.MathUtils.lerp(camera.position.y, ty, 0.06);
       camera.position.z = THREE.MathUtils.lerp(camera.position.z, 200, 0.06); // Extremely close zoom focus
       
       controlsRef.current.target.set(
           THREE.MathUtils.lerp(controlsRef.current.target.x, tx, 0.06),
           THREE.MathUtils.lerp(controlsRef.current.target.y, ty, 0.06),
           0
       );
    }

    if (lineMatRef.current) {
      const targetOpacity = Math.max(0.01, 0.15 - (trueDist / 20000) * 0.15);
      const finalOp = selectedNodeId !== null || isolatedNodeId !== null ? targetOpacity * 0.1 : targetOpacity;
      lineMatRef.current.opacity = THREE.MathUtils.lerp(lineMatRef.current.opacity, finalOp, 0.1);
    }
    
    // Pulse animation for active lines
    if (highlightMatRef.current) {
        highlightMatRef.current.opacity = 0.5 + Math.sin(state.clock.elapsedTime * 6) * 0.5;
    }
    
    if (lineRef.current) {
       lineRef.current.visible = trueDist < 3500 && isolatedNodeId === null; // Hide mesh connections when isolated completely
    }

    if (meshRef.current && data) {
         if (isolatedNodeId !== null) {
              meshRef.current.count = data.nodeCount; // need full buffer to cherrypick visible ones in isolation
         } else if (trueDist > 10000) {
             meshRef.current.count = Math.max(10, Math.floor(data.nodeCount * 0.1));
         } else if (trueDist > 6000) {
             meshRef.current.count = Math.max(10, Math.floor(data.nodeCount * 0.25));
         } else if (trueDist > 3000) {
             meshRef.current.count = Math.max(10, Math.floor(data.nodeCount * 0.5));
         } else {
             meshRef.current.count = data.nodeCount;
         }
    }
  });

  const getClosestNode = (point) => {
    let closestId = -1;
    let minDist = 400 * 400; // squared distance

    for (let i = 0; i < data.nodeCount; i++) {
      const dx = data.positions[i * 3] - point.x;
      const dy = data.positions[i * 3 + 1] - point.y;

      if (Math.abs(dx) < 400 && Math.abs(dy) < 400) {
        const distSq = dx * dx + dy * dy;
        if (distSq < minDist) {
          minDist = distSq;
          closestId = i;
        }
      }
    }
    return closestId === -1 ? null : closestId;
  };

  const handlePointerDown = (e) => {
    if (!data || !onSelectNode) return;
    onSelectNode(getClosestNode(e.point));
  };

  const handleDoubleClick = (e) => {
    if (!data) return;
    const clickedId = getClosestNode(e.point);
    setIsolatedNodeId(clickedId);
    if (onSelectNode) {
       onSelectNode(clickedId);
    }
  };

  if (!data) return null;

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableRotate={false}
        enableDamping
        dampingFactor={0.05}
        maxDistance={25000}
        minDistance={50}
        mouseButtons={{
          LEFT: 2,
          MIDDLE: 1,
          RIGHT: 0
        }}
      />

      {/* Invisible raycast map plane. Using React Three Fiber's native onClick on 100k nodes crashes. */}
      <mesh visible={false} onClick={handlePointerDown} onDoubleClick={handleDoubleClick}>
        <planeGeometry args={[200000, 200000]} />
      </mesh>

      <gridHelper args={[100000, 200, '#1f2937', '#111827']} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -1]} />

      <instancedMesh
        ref={meshRef}
        args={[nodeGeometry, null, data.nodeCount]}
        frustumCulled={false}
      >
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {lineGeometry && (
        <lineSegments ref={lineRef} geometry={lineGeometry} frustumCulled={false}>
          <lineBasicMaterial
            ref={lineMatRef}
            color="#5ba4ff"
            opacity={0.15}
            transparent={true}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </lineSegments>
      )}

      {/* Selected High-Glow Overlays */}
      {highlightEdgesGeo && (
        <lineSegments geometry={highlightEdgesGeo} renderOrder={999}>
          <lineBasicMaterial
            ref={highlightMatRef}
            color="#ffffff"
            opacity={1.0}
            transparent={true}
            depthTest={false}
            blending={THREE.AdditiveBlending}
          />
        </lineSegments>
      )}
    </>
  );
}
