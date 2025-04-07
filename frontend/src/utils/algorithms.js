// Graph data and coordinates will be fetched from the backend
let graph = {};
let coordinates = {};

// Function to fetch graph and coordinates data
export const initializeGraphData = async () => {
    try {
        // Fetch coordinates
        const coordResponse = await fetch('http://localhost:5000/api/coordinates');
        if (!coordResponse.ok) throw new Error('Failed to fetch coordinates');
        coordinates = await coordResponse.json();

        // Fetch graph structure
        const graphResponse = await fetch('http://localhost:5000/api/graph');
        if (!graphResponse.ok) throw new Error('Failed to fetch graph');
        graph = await graphResponse.json();

        console.log('Initialized coordinates:', coordinates);
        console.log('Initialized graph:', graph);

        return { graph, coordinates };
    } catch (error) {
        console.error('Error initializing graph data:', error);
        throw error;
    }
};

// Calculate distance between two points using Haversine formula
export const calculateDistance = (lat1, lng1, lat2, lng2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
        Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
};

// Dijkstra's algorithm implementation
export function dijkstra(graph, start, end) {
    console.log('Starting Dijkstra with:', { start, end });
    
    if (!graph || !start || !end) {
        console.error('Invalid input:', { graph: !!graph, start, end });
        return { path: [], distance: Infinity };
    }

    // Initialize data structures
    const distances = {};
    const previous = {};
    const unvisited = new Set();

    // Initialize all distances to Infinity and add nodes to unvisited set
    Object.keys(graph).forEach(node => {
        distances[node] = Infinity;
        previous[node] = null;
        unvisited.add(node);
    });

    // Set distance to start node as 0
    distances[start] = 0;
    console.log('Initial state:', { distances, unvisited: Array.from(unvisited) });

    while (unvisited.size > 0) {
        // Find the unvisited node with minimum distance
        let minDistance = Infinity;
        let current = null;
        
        unvisited.forEach(node => {
            if (distances[node] < minDistance) {
                minDistance = distances[node];
                current = node;
            }
        });

        // If we can't find a node to process or we've reached the end
        if (current === null || distances[current] === Infinity) {
            console.error('No path exists to destination');
            return { path: [], distance: Infinity };
        }

        // If we've reached the end node
        if (current === end) {
            break;
        }

        // Remove current node from unvisited set
        unvisited.delete(current);
        console.log('Processing node:', current, 'with distance:', distances[current]);

        // Update distances to neighbors
        const neighbors = graph[current];
        if (!neighbors) {
            console.error('No neighbors found for node:', current);
            continue;
        }

        Object.entries(neighbors).forEach(([neighbor, weight]) => {
            if (!unvisited.has(neighbor)) return;

            const distance = distances[current] + weight;
            if (distance < distances[neighbor]) {
                distances[neighbor] = distance;
                previous[neighbor] = current;
                console.log('Updated neighbor:', neighbor, 'new distance:', distance);
            }
        });
    }

    // Reconstruct path
    const path = [];
    let current = end;
    
    while (current !== null) {
        path.unshift(current);
        current = previous[current];
    }

    console.log('Found path:', path, 'with total distance:', distances[end]);
    return {
        path: path,
        distance: distances[end]
    };
}

// Find nearest node to given coordinates
export const findNearestNode = (lat, lng, nodeCoordinates) => {
    let nearestNode = null;
    let minDistance = Infinity;

    console.log('Finding nearest node for coordinates:', lat, lng);
    console.log('Available coordinates:', nodeCoordinates);

    if (!nodeCoordinates || typeof nodeCoordinates !== 'object') {
        console.error('Invalid coordinates object:', nodeCoordinates);
        return null;
    }

    for (let nodeId in nodeCoordinates) {
        const [nodeLat, nodeLng] = nodeCoordinates[nodeId];
        const distance = calculateDistance(lat, lng, nodeLat, nodeLng);
        console.log(`Checking node ${nodeId}: [${nodeLat}, ${nodeLng}], distance: ${distance} km`);
        
        if (distance < minDistance) {
            minDistance = distance;
            nearestNode = nodeId;
            console.log(`New nearest node found: ${nodeId} at distance ${distance} km`);
        }
    }

    console.log('Final nearest node:', nearestNode, 'with distance:', minDistance, 'km');
    return nearestNode;
};

// Export graph and coordinates for compatibility
export { graph, coordinates };