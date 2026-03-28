import { apiUrl } from './api.js';

let graph = {};
let coordinates = {};

const EARTH_RADIUS_KM = 6371;
const INCIDENT_VIRTUAL_NODE = '__incident__';

class MinPriorityQueue {
    constructor() {
        this.heap = [];
    }

    enqueue(priority, value) {
        this.heap.push({ priority, value });
        this.bubbleUp(this.heap.length - 1);
    }

    dequeue() {
        if (this.heap.length === 0) {
            return null;
        }

        const root = this.heap[0];
        const end = this.heap.pop();

        if (this.heap.length > 0) {
            this.heap[0] = end;
            this.bubbleDown(0);
        }

        return root;
    }

    isEmpty() {
        return this.heap.length === 0;
    }

    bubbleUp(index) {
        while (index > 0) {
            const parentIndex = Math.floor((index - 1) / 2);
            if (this.heap[parentIndex].priority <= this.heap[index].priority) {
                break;
            }

            [this.heap[parentIndex], this.heap[index]] = [this.heap[index], this.heap[parentIndex]];
            index = parentIndex;
        }
    }

    bubbleDown(index) {
        const length = this.heap.length;

        while (true) {
            let smallest = index;
            const left = (2 * index) + 1;
            const right = left + 1;

            if (left < length && this.heap[left].priority < this.heap[smallest].priority) {
                smallest = left;
            }

            if (right < length && this.heap[right].priority < this.heap[smallest].priority) {
                smallest = right;
            }

            if (smallest === index) {
                break;
            }

            [this.heap[index], this.heap[smallest]] = [this.heap[smallest], this.heap[index]];
            index = smallest;
        }
    }
}

const degToRad = (value) => value * Math.PI / 180;

const toCartesianKm = (lat, lng, referenceLat) => ({
    x: EARTH_RADIUS_KM * degToRad(lng) * Math.cos(degToRad(referenceLat)),
    y: EARTH_RADIUS_KM * degToRad(lat),
});

const cloneGraph = (network) =>
    Object.fromEntries(
        Object.entries(network).map(([node, neighbors]) => [node, { ...neighbors }])
    );

const getUniqueEdges = (network) => {
    const seen = new Set();
    const edges = [];

    Object.entries(network).forEach(([from, neighbors]) => {
        Object.keys(neighbors || {}).forEach((to) => {
            const key = [from, to].sort().join('::');
            if (seen.has(key)) {
                return;
            }

            seen.add(key);
            edges.push([from, to]);
        });
    });

    return edges;
};

const projectPointOntoSegment = (pointLat, pointLng, startCoords, endCoords) => {
    const [startLat, startLng] = startCoords;
    const [endLat, endLng] = endCoords;
    const referenceLat = (pointLat + startLat + endLat) / 3;

    const point = toCartesianKm(pointLat, pointLng, referenceLat);
    const start = toCartesianKm(startLat, startLng, referenceLat);
    const end = toCartesianKm(endLat, endLng, referenceLat);

    const abx = end.x - start.x;
    const aby = end.y - start.y;
    const apx = point.x - start.x;
    const apy = point.y - start.y;
    const segmentLengthSquared = (abx * abx) + (aby * aby);
    const rawT = segmentLengthSquared === 0 ? 0 : ((apx * abx) + (apy * aby)) / segmentLengthSquared;
    const t = Math.max(0, Math.min(1, rawT));

    const projectedPoint = [
        startLat + ((endLat - startLat) * t),
        startLng + ((endLng - startLng) * t),
    ];
    const projectedCartesian = {
        x: start.x + (abx * t),
        y: start.y + (aby * t),
    };
    const perpendicularDistanceKm = Math.hypot(
        point.x - projectedCartesian.x,
        point.y - projectedCartesian.y
    );
    const segmentLengthKm = calculateDistance(startLat, startLng, endLat, endLng);

    return {
        projectedPoint,
        perpendicularDistanceKm,
        distanceFromStartKm: segmentLengthKm * t,
        distanceFromEndKm: segmentLengthKm * (1 - t),
        segmentLengthKm,
        t,
    };
};

export const parseCoordinatePair = (value) => {
    const [latText, lngText] = String(value || '')
        .split(',')
        .map((coord) => coord.trim());

    const lat = Number(latText);
    const lng = Number(lngText);

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
        return null;
    }

    return [lat, lng];
};

export const formatCoordinatePair = (lat, lng, precision = 6) =>
    `${Number(lat).toFixed(precision)}, ${Number(lng).toFixed(precision)}`;

// Initialize system with data from backend
export const initializeGraphData = async () => {
    try {
        const coordResponse = await fetch(apiUrl('/api/coordinates'));
        coordinates = await coordResponse.json();

        const graphResponse = await fetch(apiUrl('/api/graph'));
        graph = await graphResponse.json();

        return { graph, coordinates };
    } catch (error) {
        console.error('Error initializing graph data:', error);
        throw error;
    }
};

// Calculate distance between two points using Haversine formula
export const calculateDistance = (lat1, lng1, lat2, lng2) => {
    const dLat = degToRad(lat2 - lat1);
    const dLng = degToRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(degToRad(lat1)) *
            Math.cos(degToRad(lat2)) *
            Math.sin(dLng / 2) *
            Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return EARTH_RADIUS_KM * c;
};

// Dijkstra's algorithm implementation
export function dijkstra(network, start, end) {
    if (!network || !start || !end || !network[start]) {
        return { path: [], distance: Infinity };
    }

    const distances = {};
    const previous = {};
    const queue = new MinPriorityQueue();

    Object.keys(network).forEach((node) => {
        distances[node] = Infinity;
        previous[node] = null;
    });

    distances[start] = 0;
    queue.enqueue(0, start);

    while (!queue.isEmpty()) {
        const currentEntry = queue.dequeue();
        const current = currentEntry.value;
        const currentDistance = currentEntry.priority;

        if (currentDistance > distances[current]) {
            continue;
        }

        if (current === end) {
            break;
        }

        Object.entries(network[current] || {}).forEach(([neighbor, weight]) => {
            if (!Number.isFinite(weight)) {
                return;
            }

            const nextDistance = currentDistance + weight;
            if (nextDistance < (distances[neighbor] ?? Infinity)) {
                distances[neighbor] = nextDistance;
                previous[neighbor] = current;
                queue.enqueue(nextDistance, neighbor);
            }
        });
    }

    if (!Number.isFinite(distances[end])) {
        return { path: [], distance: Infinity };
    }

    const path = [];
    let current = end;

    while (current !== null) {
        path.unshift(current);
        current = previous[current];
    }

    return {
        path,
        distance: distances[end],
    };
}

// Find nearest node to given coordinates
export const findNearestNode = (lat, lng, nodeCoordinates) => {
    let nearestNode = null;
    let minDistance = Infinity;

    if (!nodeCoordinates || typeof nodeCoordinates !== 'object') {
        return null;
    }

    Object.entries(nodeCoordinates).forEach(([nodeId, [nodeLat, nodeLng]]) => {
        const distance = calculateDistance(lat, lng, nodeLat, nodeLng);
        if (distance < minDistance) {
            minDistance = distance;
            nearestNode = nodeId;
        }
    });

    return nearestNode;
};

export const findNearestEdgePoint = (lat, lng, network, nodeCoordinates) => {
    let bestMatch = null;

    getUniqueEdges(network).forEach(([from, to]) => {
        const startCoords = nodeCoordinates[from];
        const endCoords = nodeCoordinates[to];

        if (!startCoords || !endCoords) {
            return;
        }

        const projection = projectPointOntoSegment(lat, lng, startCoords, endCoords);

        if (!bestMatch || projection.perpendicularDistanceKm < bestMatch.perpendicularDistanceKm) {
            bestMatch = {
                from,
                to,
                ...projection,
            };
        }
    });

    return bestMatch;
};

export const getRouteToPoint = ({
    network,
    nodeCoordinates,
    startLat,
    startLng,
    endLat,
    endLng,
    startNodeId,
}) => {
    if (!network || !nodeCoordinates) {
        return {
            path: [],
            displayNodes: [],
            pathCoordinates: [],
            distance: Infinity,
            networkDistance: Infinity,
            approachDistance: Infinity,
        };
    }

    const routeStartNode = startNodeId || findNearestNode(startLat, startLng, nodeCoordinates);
    if (!routeStartNode) {
        return {
            path: [],
            displayNodes: [],
            pathCoordinates: [],
            distance: Infinity,
            networkDistance: Infinity,
            approachDistance: Infinity,
        };
    }

    const nearestEdge = findNearestEdgePoint(endLat, endLng, network, nodeCoordinates);
    let workingGraph = network;
    let workingCoordinates = nodeCoordinates;
    let destinationNode = findNearestNode(endLat, endLng, nodeCoordinates);
    let snappedPoint = destinationNode ? nodeCoordinates[destinationNode] : null;
    let approachDistance = snappedPoint
        ? calculateDistance(endLat, endLng, snappedPoint[0], snappedPoint[1])
        : Infinity;

    if (nearestEdge) {
        workingGraph = cloneGraph(network);
        workingCoordinates = {
            ...nodeCoordinates,
            [INCIDENT_VIRTUAL_NODE]: nearestEdge.projectedPoint,
        };
        destinationNode = INCIDENT_VIRTUAL_NODE;
        snappedPoint = nearestEdge.projectedPoint;
        approachDistance = calculateDistance(
            endLat,
            endLng,
            nearestEdge.projectedPoint[0],
            nearestEdge.projectedPoint[1]
        );

        if (!workingGraph[INCIDENT_VIRTUAL_NODE]) {
            workingGraph[INCIDENT_VIRTUAL_NODE] = {};
        }

        const connect = (from, to, distance) => {
            if (!workingGraph[from]) {
                workingGraph[from] = {};
            }
            workingGraph[from][to] = distance;
        };

        connect(INCIDENT_VIRTUAL_NODE, nearestEdge.from, nearestEdge.distanceFromStartKm);
        connect(INCIDENT_VIRTUAL_NODE, nearestEdge.to, nearestEdge.distanceFromEndKm);
        connect(nearestEdge.from, INCIDENT_VIRTUAL_NODE, nearestEdge.distanceFromStartKm);
        connect(nearestEdge.to, INCIDENT_VIRTUAL_NODE, nearestEdge.distanceFromEndKm);
    }

    if (!destinationNode) {
        return {
            path: [],
            displayNodes: [],
            pathCoordinates: [],
            distance: Infinity,
            networkDistance: Infinity,
            approachDistance: Infinity,
        };
    }

    const result = dijkstra(workingGraph, routeStartNode, destinationNode);
    if (!result.path.length) {
        return {
            path: [],
            displayNodes: [],
            pathCoordinates: [],
            distance: Infinity,
            networkDistance: Infinity,
            approachDistance: Infinity,
        };
    }

    const pathCoordinates = result.path
        .map((nodeId) => workingCoordinates[nodeId])
        .filter(Boolean);
    const shouldAppendIncidentPoint =
        !snappedPoint ||
        calculateDistance(snappedPoint[0], snappedPoint[1], endLat, endLng) > 0.001;

    if (shouldAppendIncidentPoint) {
        pathCoordinates.push([endLat, endLng]);
    }

    const displayNodes = result.path
        .filter((nodeId) => nodeId !== INCIDENT_VIRTUAL_NODE)
        .concat('Incident');

    return {
        path: result.path,
        displayNodes,
        pathCoordinates,
        distance: result.distance + approachDistance,
        networkDistance: result.distance,
        approachDistance,
        snappedPoint,
        startNode: routeStartNode,
        destinationNode,
    };
};

// Export graph and coordinates for compatibility
export { graph, coordinates };
