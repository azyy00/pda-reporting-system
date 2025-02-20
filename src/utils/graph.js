const graph = {
  A1: { A3: 52, A2: 139 },
  A3: { A4: 54 },
  A4: { A5: 86 },
  A5: { B1: 88 },
  B1: { B2: 53 },
  B2: { B3: 105 },
  B3: { A2: 67, B4: 59 }
};

const coordinates = {
  A1: [13.6992, 123.4887],
  A2: [13.6993, 123.4900],
  A3: [13.6991, 123.4882],
  A4: [13.6983, 123.4882],
  A5: [13.6983, 123.4890],
  B1: [13.6987, 123.4890],
  B2: [13.6987, 123.4900],
  B3: [13.6993, 123.4900],
  B4: [13.6982, 123.4900]
};

export function dijkstra(graph, startNode) {
  const distances = {};
  const visited = {};
  const previous = {};
  const queue = [];

  for (let node in graph) {
    distances[node] = Infinity;
    previous[node] = null;
  }
  distances[startNode] = 0;
  queue.push([startNode, 0]);

  while (queue.length) {
    const [currentNode, currentDistance] = queue.shift();

    if (!visited[currentNode]) {
      visited[currentNode] = true;

      for (let neighbor in graph[currentNode]) {
        const distance = graph[currentNode][neighbor];
        const totalDistance = currentDistance + distance;

        if (totalDistance < distances[neighbor]) {
          distances[neighbor] = totalDistance;
          previous[neighbor] = currentNode;
          queue.push([neighbor, totalDistance]);
        }
      }
    }
  }

  return { distances, previous };
}

// Export all at once
export { graph, coordinates };