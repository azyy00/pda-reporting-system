
// Add these constants at the top after imports
const graph = {
    "A1": { "A2": 1, "A3": 1 },
    "A2": { "B1": 1, "A1": 1, "A4": 1 },
    "A3": { "A1": 1, "B2": 1, "A7": 1, "B10": 1 },
    "A4": { "A2": 1, "A5": 1, "B6": 1 },
    "A5": { "A4": 1, "A6": 1, "A8": 1, "A10": 1 },
    "A6": { "A5": 1, "A7": 1 },
    "A7": { "A3": 1, "A8": 1, "A6": 1, "C4": 1 },
    "A8": { "A7": 1, "A9": 1, "A5": 1, "C5": 1 },
    "A9": { "A8": 1, "A10": 1, "D1": 1, "C9": 1 },
    "A10": { "A9": 1, "B6": 1, "A5": 1, "D4": 1 },
    "B1": { "B3": 1, "A2": 1, "B2": 1},
    "B2": { "B1": 1, "A3": 1, "C2": 1 },
    "B3": { "B5": 1, "B4": 1, "B1": 1 },
    "B4": { "B3": 1, "E2": 1, "B6": 1, "B7": 1 },
    "B5": { "F10": 1, "B3": 1 },
    "B6": { "B4": 1, "A4": 1, "A10": 1, "B8": 1 },
    "B7": { "B9": 1, "B4": 1, "B8": 1 },
    "B8": { "B7": 1, "B6": 1, "D4": 1, "D7": 1 },
    "B9": { "G1": 1, "B7": 1 },
    "B10": { "A3": 1, "C4": 1, "C1": 1 },
    "C1": { "C2": 1, "C3": 1, "B10": 1 },
    "C2": { "B2": 1, "C1": 1 },
    "C3": { "C1": 1},
    "C4": { "A7": 1, "B10": 1, "C6": 1, "C5": 1 },
    "C5": { "C4": 1, "A8": 1, "C7": 1, "C9": 1 },
    "C6": { "C4": 1, "C7": 1 },
    "C7": { "C5": 1, "C6": 1, "C8": 1 },
    "C8": { "C7": 1, "H1": 1 },
    "C9": { "C5": 1, "C10": 1, "A9": 1 },
    "C10":{ "C9": 1, "D1": 1, "D3": 1 },
    "D1": { "C10": 1, "A9": 1, "D2": 1, "D4": 1 },
    "D2": { "D5": 1, "D1": 1, "D3": 1 },
    "D3": { "C10": 1, "D2": 1, "G10": 1 },
    "D4": { "A10": 1, "B8": 1, "D5": 1, "D1": 1 },
    "D5": { "D4": 1, "D6": 1, "D2": 1 },
    "D6": { "D5": 1, "D7": 1 },
    "D7": { "D6": 1, "D8": 1, "B8": 1 },
    "D8": { "D7": 1, "D9": 1, "G4": 1 },
    "D9": { "D8": 1, "D10": 1, "G3": 1 },
    "D10": { "D9": 1, "E1": 1 },
    "E1": { "D10": 1, "E2": 1, "G1": 1, "F3": 1 },
    "E2": { "F9": 1, "E1": 1, "B4": 1 },
    "E3": { "F4": 1, "F10": 1, "F9": 1 },
    "E4": { "E5": 1, "F5": 1, "E7": 1 },
    "E5": { "E4": 1, "E6": 1 },
    "E6": { "E5": 1, "E7": 1, "E8": 1 },
    "E7": { "E4": 1, "E6": 1, "E9": 1 },
    "E8": { "E6": 1, "E9": 1, "E10": 1 },
    "E9": { "E7": 1, "E8": 1, "F1": 1 },
    "E10": { "E8": 1, "F1": 1, "F2": 1 },
    "F1": { "E10": 1, "E9": 1, "F3": 1 },
    "F2": { "E10": 1, "F3": 1 },
    "F3": { "F2": 1, "F1": 1, "E1": 1 },
    "F4": { "F5": 1, "E3": 1, "F7": 1 },
    "F5": { "E4": 1, "F4": 1, "F6": 1 },
    "F6": { "F5": 1, "F7": 1, "F8": 1 },
    "F7": { "F4": 1, "F6": 1 },
    "F8": { "F6": 1, "F9": 1 },
    "F9": { "F8": 1, "E2": 1, "E3": 1 },
    "F10": { "E3": 1, "B5": 1 },
    "G1": { "E1": 1, "B9": 1, "G2": 1 },
    "G2": { "G1": 1 },
    "G3": { "D9": 1 },
    "G4": { "D8": 1, "G5": 1 },
    "G5": { "G4": 1, "G6": 1 },
    "G6": { "G5": 1, "G7": 1 },
    "G7": { "G6": 1, "G8": 1 },
    "G8": { "G7": 1, "G9": 1 },
    "G9": { "G8": 1, "G10": 1 },
    "G10": { "D3": 1, "G9": 1 },
    "H1": { "C8": 1, "G10": 1 }
    
  };
  
  const coordinates = {
    'A1': [13.699208, 123.488681], 'A2': [13.699149, 123.488221],
              'A3': [13.699368, 123.489980], 'A4': [13.698364, 123.488196],
              'A5': [13.698301, 123.489024], 'A6': [13.698728, 123.489034],
              'A7': [13.698762, 123.490014], 'A8': [13.698245, 123.490011],
              'A9': [13.697875, 123.490022], 'A10': [13.697858, 123.489030],
              'B1': [13.699606, 123.488171], 'B2': [13.700247, 123.489926],
              'B3': [13.699146, 123.486900], 'B4': [13.697783, 123.486905],
              'B5': [13.698998, 123.486036], 'B6': [13.697838, 123.488179],
              'B7': [13.696867, 123.486868], 'B8': [13.696861, 123.488140],
              'B9': [13.696837, 123.486491], 'B10': [13.699646, 123.491924],
              'C1': [13.700565, 123.491895], 'C2': [13.700402, 123.490970],
              'C3': [13.700838, 123.492998], 'C4': [13.698776, 123.491974],
              'C5': [13.698165, 123.492020], 'C6': [13.698856, 123.494610],
              'C7': [13.698109, 123.494595], 'C8': [13.697762, 123.495973],
              'C9': [13.697909, 123.492027], 'C10': [13.696925, 123.492063],
              'D1': [13.696867, 123.490069], 'D2': [13.696142, 123.490097],
              'D3': [13.696348, 123.492127], 'D4': [13.696903, 123.489051],
              'D5': [13.696022, 123.489160], 'D6': [13.695563, 123.489277],
              'D7': [13.695309, 123.488162], 'D8': [13.695217, 123.487718],
              'D9': [13.694362, 123.484679], 'D10': [13.694148, 123.483893],
              'E1': [13.696391, 123.483597], 'E2': [13.697178, 123.483450],
              'E3': [13.698649, 123.483274], 'E4': [13.699137, 123.481457],
              'E5': [13.699375, 123.480658], 'E6': [13.698253, 123.480420],
              'E7': [13.698149, 123.481462], 'E8': [13.697806, 123.480417],
              'E9': [13.697720, 123.481495], 'E10': [13.696611, 123.480873],
              'F1': [13.697021, 123.481569], 'F2': [13.695979, 123.481021],
              'F3': [13.696077, 123.481812], 'F4': [13.698843, 123.482426],
              'F5': [13.699074, 123.481638], 'F6': [13.698610, 123.481601],
              'F7': [13.698465, 123.482325], 'F8': [13.697695, 123.481662],
              'F9': [13.697941, 123.483354], 'F10': [13.698885, 123.485161],
              'G1': [13.696780215809977, 123.48597164839553], 'G2': [13.695886, 123.485995],
              'G3': [13.693068, 123.485034], 'G4': [13.694358, 123.487732],
              'G5': [13.694223, 123.487709], 'G6': [13.693819, 123.487637],
              'G7': [13.692837, 123.487414], 'G8': [13.693722, 123.489786],
              'G9': [13.693317, 123.489903], 'G10': [13.693009, 123.489996],
              'H1': [13.697165, 123.495206]
    
  };

// Add Dijkstra's algorithm implementation
function dijkstra(graph, start, end) {
  // ... existing dijkstra implementation ...
}

const PlumberMap = () => {
  // Add state for path information
  const [pathInfo, setPathInfo] = useState({ distance: 0, nodes: [] });
  const [showPathInfo, setShowPathInfo] = useState(false);

  // ... existing refs and state ...

  // Add the drawPath function
  const drawPath = (path) => {
    // Clear existing path and markers
    if (pathLayerRef.current) {
      mapRef.current.removeLayer(pathLayerRef.current);
    }
    if (markersLayerRef.current) {
      mapRef.current.removeLayer(markersLayerRef.current);
    }

    // Create layers
    pathLayerRef.current = L.layerGroup().addTo(mapRef.current);
    markersLayerRef.current = L.layerGroup().addTo(mapRef.current);

    // Calculate total distance and draw path
    let totalDistance = 0;
    const pathPoints = [];

    for (let i = 0; i < path.length - 1; i++) {
      const [lat1, lng1] = coordinates[path[i]];
      const [lat2, lng2] = coordinates[path[i + 1]];
      
      // Draw path segment
      L.polyline([[lat1, lng1], [lat2, lng2]], {
        color: '#FF0000',
        weight: 4,
        opacity: 0.8,
        smoothFactor: 1
      }).addTo(pathLayerRef.current);

      // Calculate distance
      const distance = mapRef.current.distance([lat1, lng1], [lat2, lng2]);
      totalDistance += distance;
      pathPoints.push(path[i]);
    }
    pathPoints.push(path[path.length - 1]);

    // Update path information
    setPathInfo({
      distance: (totalDistance / 1000).toFixed(2),
      nodes: pathPoints
    });
  };

  // Modify your existing useEffect
  useEffect(() => {
    // ... existing map initialization code ...

    if (location) {
      const [targetLat, targetLng] = location.split(', ').map(Number);
      const startNode = 'A1'; // MDRRMO Office
      const endNode = findNearestNode(targetLat, targetLng);
      const path = dijkstra(graph, startNode, endNode);
      drawPath(path);
    }

    // ... rest of your useEffect code ...
  }, [location]);

  // Add this component for mobile path info display
  const PathInfoOverlay = () => (
    <div
      className={`position-fixed bottom-0 start-0 w-100 bg-white shadow-lg transition-transform ${
        showPathInfo ? 'translate-y-0' : 'translate-y-100'
      }`}
      style={{
        zIndex: 1000,
        maxHeight: '40vh',
        overflowY: 'auto',
        borderTopLeftRadius: '15px',
        borderTopRightRadius: '15px',
        transform: showPathInfo ? 'translateY(0)' : 'translateY(100%)',
        transition: 'transform 0.3s ease-in-out'
      }}
    >
      <div className="p-3">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h6 className="mb-0 text-danger">
            <i className="bi bi-graph-up me-2"></i>
            Route Information
          </h6>
          <button
            className="btn btn-sm btn-outline-secondary"
            onClick={() => setShowPathInfo(false)}
          >
            <i className="bi bi-x-lg"></i>
          </button>
        </div>
        <div className="mb-3">
          <strong>Total Distance:</strong>
          <span className="ms-2">{pathInfo.distance} km</span>
        </div>
        <div className="path-sequence">
          {pathInfo.nodes.map((node, index) => (
            <div key={node} className="d-flex align-items-center mb-2">
              <i className="bi bi-circle-fill text-danger me-2" style={{ fontSize: '8px' }}></i>
              <span>Node {node}</span>
              {index < pathInfo.nodes.length - 1 && (
                <i className="bi bi-arrow-down ms-2" style={{ fontSize: '12px' }}></i>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // Add a floating button to show path info
  const FloatingButton = () => (
    <button
      className="btn btn-danger rounded-circle shadow position-fixed"
      style={{
        bottom: '20px',
        right: '20px',
        zIndex: 1001,
        width: '50px',
        height: '50px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
      onClick={() => setShowPathInfo(!showPathInfo)}
    >
      <i className="bi bi-map"></i>
    </button>
  );

  // Modify your return statement to include new components
  return (
    <div className="position-relative">
      <div 
        ref={containerRef}
        style={{ height: '100vh', width: '100%' }}
      />
      {pathInfo.distance > 0 && (
        <>
          <FloatingButton />
          <PathInfoOverlay />
        </>
      )}
      {/* ... existing loading and error overlays ... */}
    </div>
  );
};

export default PlumberMap;
