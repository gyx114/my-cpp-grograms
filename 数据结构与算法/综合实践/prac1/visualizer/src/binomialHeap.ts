export interface TreeView {
  id: number
  key: number
  degree: number
  infinitesimal: boolean
  children: TreeView[]
}

export interface HeapSnapshot {
  size: number
  roots: TreeView[]
}

export interface HeapEvent {
  title: string
  detail: string
  focusIds: number[]
  snapshot: HeapSnapshot
}

export type HeapRecorder = (event: HeapEvent) => void

interface HeapNode {
  id: number
  key: number
  infinitesimal: boolean
  children: HeapNode[]
  parent: HeapNode | null
}

let nextNodeId = 1

export class BinomialHeapModel {
  private roots: HeapNode[] = []
  private count = 0

  get size(): number {
    return this.count
  }

  snapshot(): HeapSnapshot {
    return this.snapshotOf(this.roots, this.count)
  }

  clear(): void {
    this.roots = []
    this.count = 0
  }

  make(key: number, record?: HeapRecorder): void {
    const root = this.createNode(key)
    this.roots = [root]
    this.count = 1
    this.emit(record, '建立单节点堆', `创建节点 ${key}，得到一棵 B₀。`, [root.id])
  }

  insert(key: number, record?: HeapRecorder): void {
    const node = this.createNode(key)
    const inputRoots = [...this.roots, node]
    const nextSize = this.count + 1

    this.emit(
      record,
      '插入新节点',
      `将 ${key} 作为一棵新的 B₀ 加入森林，接下来按度数合并。`,
      [node.id],
      inputRoots,
      nextSize,
    )
    this.consolidate(inputRoots, nextSize, record)
  }

  union(other: BinomialHeapModel, record?: HeapRecorder): void {
    if (other === this) {
      throw new Error('不能将堆与自身合并。')
    }

    const inputRoots = [...this.roots, ...other.roots]
    const totalSize = this.count + other.count
    other.roots = []
    other.count = 0
    this.roots = []
    this.count = totalSize

    this.emit(
      record,
      '归并两条根链表',
      `将两堆的 ${inputRoots.length} 棵二项树按度数排列，准备处理进位。`,
      [],
      inputRoots,
      totalSize,
    )
    this.consolidate(inputRoots, totalSize, record)
  }

  findMin(record?: HeapRecorder): number {
    const root = this.minimumRoot()
    if (!root) {
      throw new Error('空堆没有最小值。')
    }
    this.emit(record, '查找最小值', `最小根节点的键值为 ${root.key}。`, [root.id])
    return root.key
  }

  extractMin(record?: HeapRecorder): number {
    const root = this.minimumRoot()
    if (!root) {
      throw new Error('空堆不能提取最小值。')
    }
    const result = root.key
    this.emit(record, '选中最小根', `找到最小值 ${result}，将移除该根并提升它的孩子。`, [root.id])
    this.removeRoot(root, record, `提取最小值 ${result}`)
    return result
  }

  decreaseKey(id: number, amount: number, record?: HeapRecorder): number {
    const node = this.findNode(id)
    if (!node) {
      throw new Error('选中的节点已不存在，请重新选择。')
    }
    if (node.infinitesimal) {
      throw new Error('该节点正在删除过程中，不能再次减小键值。')
    }
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      throw new Error('减小量必须是正整数。')
    }

    const nextKey = node.key - amount
    if (!Number.isSafeInteger(nextKey)) {
      throw new Error('减小后的键值超出安全整数范围。')
    }
    node.key = nextKey
    this.emit(record, '减小键值', `节点键值减小 ${amount}，现在是 ${nextKey}。`, [node.id])

    let cursor = node
    while (cursor.parent && this.precedes(cursor, cursor.parent)) {
      const parent = cursor.parent
      this.swapEntries(cursor, parent)
      cursor = parent
      this.emit(
        record,
        '向上调整',
        `父子次序不满足最小堆性质，键值 ${nextKey} 向上交换。`,
        [id, cursor.id],
      )
    }
    return id
  }

  deleteNode(id: number, record?: HeapRecorder): number {
    const node = this.findNode(id)
    if (!node) {
      throw new Error('选中的节点已不存在，请重新选择。')
    }

    const removedKey = node.key
    node.infinitesimal = true
    this.emit(
      record,
      '标记待删除节点',
      `将键值 ${removedKey} 临时标记为无穷小，使它上浮到根。`,
      [id],
    )

    let cursor = node
    while (cursor.parent) {
      const parent = cursor.parent
      this.swapEntries(cursor, parent)
      cursor = parent
      this.emit(
        record,
        '无穷小节点上浮',
        '待删除节点与父节点交换，继续向根移动。',
        [id, cursor.id],
      )
    }
    this.removeRoot(cursor, record, `删除键值 ${removedKey}`)
    return removedKey
  }

  private createNode(key: number): HeapNode {
    return {
      id: nextNodeId++,
      key,
      infinitesimal: false,
      children: [],
      parent: null,
    }
  }

  private precedes(a: HeapNode, b: HeapNode): boolean {
    if (a.infinitesimal !== b.infinitesimal) {
      return a.infinitesimal
    }
    if (a.key !== b.key) {
      return a.key < b.key
    }
    return a.id < b.id
  }

  private swapEntries(a: HeapNode, b: HeapNode): void {
    ;[a.key, b.key] = [b.key, a.key]
    ;[a.id, b.id] = [b.id, a.id]
    ;[a.infinitesimal, b.infinitesimal] = [b.infinitesimal, a.infinitesimal]
  }

  private minimumRoot(): HeapNode | undefined {
    return this.roots.reduce<HeapNode | undefined>(
      (minimum, root) => (!minimum || this.precedes(root, minimum) ? root : minimum),
      undefined,
    )
  }

  private findNode(id: number): HeapNode | undefined {
    const stack = [...this.roots]
    while (stack.length > 0) {
      const node = stack.pop()!
      if (node.id === id) {
        return node
      }
      stack.push(...node.children)
    }
    return undefined
  }

  private link(a: HeapNode, b: HeapNode): HeapNode {
    const winner = this.precedes(a, b) ? a : b
    const loser = winner === a ? b : a
    loser.parent = winner
    winner.children.push(loser)
    return winner
  }

  private consolidate(inputRoots: HeapNode[], nextSize: number, record?: HeapRecorder): void {
    const pending = [...inputRoots].sort((a, b) => a.children.length - b.children.length)
    for (const root of pending) {
      root.parent = null
    }

    this.roots = []
    this.count = nextSize
    let carry: HeapNode | null = null

    while (pending.length > 0 || carry) {
      const degree = Math.min(
        pending[0]?.children.length ?? Number.POSITIVE_INFINITY,
        carry?.children.length ?? Number.POSITIVE_INFINITY,
      )
      const sameDegree: HeapNode[] = []
      while (pending[0]?.children.length === degree) {
        sameDegree.push(pending.shift()!)
      }
      if (carry?.children.length === degree) {
        sameDegree.push(carry)
        carry = null
      }

      let detail = `处理 B${degree}：`
      if (sameDegree.length === 1) {
        this.roots.push(sameDegree[0])
        detail += '保留唯一的一棵树。'
      } else if (sameDegree.length === 2) {
        carry = this.link(sameDegree[0], sameDegree[1])
        detail += `链接两棵树，产生 B${degree + 1} 进位。`
      } else if (sameDegree.length === 3) {
        this.roots.push(sameDegree[0])
        carry = this.link(sameDegree[1], sameDegree[2])
        detail += `三棵树中留一棵，另外两棵链接并产生 B${degree + 1} 进位。`
      } else {
        throw new Error(`度数 B${degree} 出现了 ${sameDegree.length} 棵树，堆结构无效。`)
      }

      const visibleRoots = [...this.roots, ...(carry ? [carry] : []), ...pending]
      if (sameDegree.length > 1) {
        this.emit(
          record,
          `处理 B${degree} 并进位`,
          detail,
          carry ? [carry.id] : sameDegree.map((root) => root.id),
          visibleRoots,
          nextSize,
        )
      }
    }

    this.roots.sort((a, b) => a.children.length - b.children.length)
  }

  private removeRoot(root: HeapNode, record: HeapRecorder | undefined, action: string): void {
    const children = [...root.children]
    for (const child of children) {
      child.parent = null
    }
    root.children = []
    this.roots = [...this.roots.filter((candidate) => candidate !== root), ...children]
    this.count -= 1

    this.emit(
      record,
      '移除根并提升孩子',
      `${action}：移除根节点，将它的 ${children.length} 棵子树拆回根链表。`,
      [root.id],
    )
    this.consolidate(this.roots, this.count, record)
  }

  private emit(
    record: HeapRecorder | undefined,
    title: string,
    detail: string,
    focusIds: number[] = [],
    roots: HeapNode[] = this.roots,
    size = this.count,
  ): void {
    record?.({
      title,
      detail,
      focusIds,
      snapshot: this.snapshotOf(roots, size),
    })
  }

  private snapshotOf(roots: HeapNode[], size: number): HeapSnapshot {
    const clone = (node: HeapNode): TreeView => ({
      id: node.id,
      key: node.key,
      degree: node.children.length,
      infinitesimal: node.infinitesimal,
      children: node.children.map(clone),
    })

    return {
      size,
      roots: roots.map(clone).sort((a, b) => a.degree - b.degree),
    }
  }
}
