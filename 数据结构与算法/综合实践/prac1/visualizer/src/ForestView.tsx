import { Network } from 'lucide-react'
import type { HeapSnapshot, TreeView } from './binomialHeap'

interface PositionedNode {
  node: TreeView
  x: number
  y: number
  parent?: PositionedNode
}

interface ForestViewProps {
  title: string
  slot: 0 | 1
  snapshot: HeapSnapshot
  active: boolean
  selectedId: number | null
  focusIds: number[]
  selectable?: boolean
  onSelect: (slot: 0 | 1, id: number) => void
}

function layoutForest(roots: TreeView[]) {
  const horizontalGap = 104
  const top = 88
  const verticalGap = 86
  const nodes: PositionedNode[] = []
  const edges: Array<{ from: PositionedNode; to: PositionedNode }> = []
  const rootPositions: PositionedNode[] = []
  let leafIndex = 0
  let maxDepth = 0

  const visit = (node: TreeView, depth: number, parent?: PositionedNode): PositionedNode => {
    maxDepth = Math.max(maxDepth, depth)
    const placeholder: PositionedNode = { node, x: 0, y: top + depth * verticalGap, parent }
    const children = node.children.map((child) => visit(child, depth + 1, placeholder))
    placeholder.x =
      children.length > 0
        ? (children[0].x + children[children.length - 1].x) / 2
        : 54 + leafIndex++ * horizontalGap
    nodes.push(placeholder)
    for (const child of children) {
      edges.push({ from: placeholder, to: child })
    }
    return placeholder
  }

  for (const root of roots) {
    rootPositions.push(visit(root, 0))
  }

  return {
    nodes,
    edges,
    rootPositions,
    width: Math.max(460, 108 + leafIndex * horizontalGap),
    height: Math.max(250, top + (maxDepth + 1) * verticalGap + 46),
  }
}

export function ForestView({
  title,
  slot,
  snapshot,
  active,
  selectedId,
  focusIds,
  selectable = true,
  onSelect,
}: ForestViewProps) {
  const layout = layoutForest(snapshot.roots)
  const highlighted = new Set(focusIds)
  const minimum = snapshot.roots.reduce<number | null>((value, root) => {
    if (root.infinitesimal) return Number.NEGATIVE_INFINITY
    return value === null ? root.key : Math.min(value, root.key)
  }, null)

  return (
    <section
      className={`heap-card${active ? ' heap-card-active' : ''}`}
      onClick={() => onSelect(slot, selectedId ?? -1)}
    >
      <header className="heap-card-head">
        <div className="heap-name">
          <span className={`heap-chip heap-chip-${slot}`}>{slot === 0 ? 'A' : 'B'}</span>
          <div>
            <h2>{title}</h2>
            <span className="heap-subtitle">{snapshot.roots.length} 棵二项树</span>
          </div>
        </div>
        <div className="heap-count">
          <strong>{snapshot.size}</strong>
          <span>节点</span>
        </div>
      </header>

      {snapshot.roots.length === 0 ? (
        <div className="empty-forest">
          <Network size={24} strokeWidth={1.6} />
          <span>空堆</span>
        </div>
      ) : (
        <div className="forest-scroll">
          <svg
            className="forest-svg"
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            role="img"
            aria-label={`${title}，共 ${snapshot.size} 个节点`}
          >
            {layout.edges.map(({ from, to }) => (
              <line
                key={`${from.node.id}-${to.node.id}`}
                className="tree-edge"
                x1={from.x}
                y1={from.y + 27}
                x2={to.x}
                y2={to.y - 27}
              />
            ))}

            {layout.rootPositions.map(({ node, x, y }) => (
              <g className="degree-label" key={`degree-${node.id}`}>
                <rect x={x - 22} y={y - 69} width="44" height="22" rx="11" />
                <text x={x} y={y - 54} textAnchor="middle">
                  B{node.degree}
                </text>
              </g>
            ))}

            {layout.nodes.map(({ node, x, y }) => {
              const isSelected = selectedId === node.id
              const isFocused = highlighted.has(node.id)
              const canSelect = selectable
              return (
                <g
                  key={node.id}
                  className={[
                    'tree-node',
                    isSelected ? 'tree-node-selected' : '',
                    isFocused ? 'tree-node-focused' : '',
                    canSelect ? 'tree-node-clickable' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  transform={`translate(${x} ${y})`}
                  onClick={(event) => {
                    event.stopPropagation()
                    if (canSelect) onSelect(slot, node.id)
                  }}
                  role={canSelect ? 'button' : undefined}
                  tabIndex={canSelect ? 0 : undefined}
                  aria-label={`键值 ${node.infinitesimal ? '负无穷' : node.key}`}
                  onKeyDown={(event) => {
                    if (canSelect && (event.key === 'Enter' || event.key === ' ')) {
                      event.preventDefault()
                      onSelect(slot, node.id)
                    }
                  }}
                >
                  <title>{node.infinitesimal ? '待删除节点' : `键值 ${node.key}`}</title>
                  <circle className="node-halo" r="31" />
                  <circle className="node-core" r="25" />
                  <text className="node-key" textAnchor="middle" dominantBaseline="central">
                    {node.infinitesimal ? '−∞' : node.key}
                  </text>
                  <text className="node-id" textAnchor="middle" y="42">
                    #{node.id}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      )}
      <footer className="heap-card-foot">
        <span>
          最小值 <strong>{minimum === Number.NEGATIVE_INFINITY ? '−∞' : minimum ?? '—'}</strong>
        </span>
      </footer>
    </section>
  )
}
