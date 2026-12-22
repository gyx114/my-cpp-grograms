import { useEffect, useState } from 'react'
import {
  Activity,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  ChevronLeft,
  ChevronRight,
  GitMerge,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react'
import { ForestView } from './ForestView'
import {
  BinomialHeapModel,
  type HeapEvent,
  type HeapRecorder,
  type HeapSnapshot,
  type TreeView,
} from './binomialHeap'
import './App.css'

type Slot = 0 | 1
type HeapPair = [HeapSnapshot, HeapSnapshot]

interface TraceFrame {
  title: string
  detail: string
  heaps: HeapPair
  focusIds: number[]
  sortedOutput: number[]
}

interface Notice {
  text: string
}

function readInteger(raw: string): number | null {
  const value = raw.trim()
  if (!value) return null
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) ? parsed : null
}

function parseIntegerList(raw: string): number[] {
  const parts = raw.trim().split(/[,\s;]+/).filter(Boolean)
  if (parts.length === 0) throw new Error('先输入一组整数，例如：8, 3, 14, 1。')
  if (parts.length > 24) throw new Error('演示输入最多支持 24 个整数。')

  const values = parts.map(Number)
  if (!values.every(Number.isSafeInteger)) {
    throw new Error('输入只能包含安全范围内的整数，可用逗号或空格分隔。')
  }
  return values
}

function findViewNode(snapshot: HeapSnapshot, id: number): TreeView | undefined {
  const stack = [...snapshot.roots]
  while (stack.length > 0) {
    const node = stack.pop()!
    if (node.id === id) return node
    stack.push(...node.children)
  }
  return undefined
}

function snapshotPair(models: [BinomialHeapModel, BinomialHeapModel]): HeapPair {
  return [models[0].snapshot(), models[1].snapshot()]
}

function App() {
  const [models] = useState<[BinomialHeapModel, BinomialHeapModel]>(() => [
    new BinomialHeapModel(),
    new BinomialHeapModel(),
  ])
  const [snapshots, setSnapshots] = useState<HeapPair>(() => snapshotPair(models))
  const [activeSlot, setActiveSlot] = useState<Slot>(0)
  const [selected, setSelected] = useState<{ slot: Slot; id: number } | null>(null)
  const [tab, setTab] = useState<'workbench' | 'sort'>('workbench')
  const [trace, setTrace] = useState<TraceFrame[]>([])
  const [frameIndex, setFrameIndex] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(320)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [valueInput, setValueInput] = useState('8')
  const [amountInput, setAmountInput] = useState('3')
  const [sortInput, setSortInput] = useState('8, 3, 14, 1, 9, 6, 12, 4')

  const makeFrame = (
    title: string,
    detail: string,
    focusIds: number[] = [],
    override?: { slot: Slot; snapshot: HeapSnapshot },
    sortedOutput: number[] = [],
  ): TraceFrame => {
    const heaps = snapshotPair(models)
    if (override) heaps[override.slot] = override.snapshot
    return { title, detail, heaps, focusIds, sortedOutput: [...sortedOutput] }
  }

  const activeFrame = frameIndex >= 0 ? trace[frameIndex] : undefined
  const visibleHeaps = activeFrame?.heaps ?? snapshots
  const focusIds = activeFrame?.focusIds ?? []
  const atLatestFrame = trace.length === 0 || frameIndex >= trace.length - 1
  const selectedNode =
    selected && selected.slot === activeSlot
      ? findViewNode(snapshots[activeSlot], selected.id)
      : undefined
  useEffect(() => {
    if (!playing || trace.length < 2) return
    const timer = window.setTimeout(() => {
      if (frameIndex >= trace.length - 1) {
        setPlaying(false)
        return
      }
      const next = frameIndex + 1
      setFrameIndex(next)
      if (next >= trace.length - 1) setPlaying(false)
    }, speed)
    return () => window.clearTimeout(timer)
  }, [frameIndex, playing, speed, trace.length])

  const runOperation = <T,>(
    slot: Slot,
    title: string,
    action: (record: HeapRecorder) => T,
    onSuccess?: (result: T) => void,
  ) => {
    if (!atLatestFrame) return

    const frames = [makeFrame(`${title} · 开始`, '')]
    const record: HeapRecorder = (event: HeapEvent) => {
      frames.push(
        makeFrame(
          event.title,
          event.detail,
          event.focusIds,
          { slot, snapshot: event.snapshot },
        ),
      )
    }

    try {
      const result = action(record)
      setSnapshots(snapshotPair(models))
      setTrace(frames)
      setFrameIndex(0)
      setPlaying(frames.length > 1)
      setNotice(null)
      onSuccess?.(result)
    } catch (error) {
      setSnapshots(snapshotPair(models))
      setPlaying(false)
      setNotice({ text: error instanceof Error ? error.message : '操作失败。' })
    }
  }

  const handleMakeHeap = () => {
    const value = readInteger(valueInput)
    if (value === null) {
      setNotice({ text: '请输入有效整数。' })
      return
    }
    runOperation(
      activeSlot,
      'Make Heap',
      (record) => models[activeSlot].make(value, record),
      () => setSelected(null),
    )
  }

  const handleInsert = () => {
    const value = readInteger(valueInput)
    if (value === null) {
      setNotice({ text: '请输入有效整数。' })
      return
    }
    runOperation(
      activeSlot,
      'Insert',
      (record) => models[activeSlot].insert(value, record),
    )
  }

  const handleFindMin = () => {
    runOperation(
      activeSlot,
      'Find-Min',
      (record) => models[activeSlot].findMin(record),
    )
  }

  const handleExtractMin = () => {
    runOperation(
      activeSlot,
      'Extract-Min',
      (record) => models[activeSlot].extractMin(record),
      () => {
        if (selected && selected.slot === activeSlot) {
          const stillExists = findViewNode(models[activeSlot].snapshot(), selected.id)
          if (!stillExists) setSelected(null)
        }
      },
    )
  }

  const handleDecreaseKey = () => {
    if (!selected || selected.slot !== activeSlot || !selectedNode) {
      setNotice({ text: '先选择一个节点。' })
      return
    }
    const amount = readInteger(amountInput)
    if (amount === null || amount <= 0) {
      setNotice({ text: '减小量必须是正整数。' })
      return
    }
    const selectedId = selected.id
    runOperation(
      activeSlot,
      'Decrease-Key',
      (record) => models[activeSlot].decreaseKey(selectedId, amount, record),
    )
  }

  const handleDelete = () => {
    if (!selected || selected.slot !== activeSlot || !selectedNode) {
      setNotice({ text: '先选择一个节点。' })
      return
    }
    const selectedId = selected.id
    runOperation(
      activeSlot,
      'Delete',
      (record) => models[activeSlot].deleteNode(selectedId, record),
      () => setSelected(null),
    )
  }

  const handleUnion = () => {
    if (models[1].size === 0) {
      setNotice({ text: '堆 B 为空。' })
      return
    }
    runOperation(
      0,
      'Union',
      (record) => models[0].union(models[1], record),
      () => {
        setActiveSlot(0)
        if (selected?.slot === 1) setSelected(null)
      },
    )
  }

  const handleClear = () => {
    models[activeSlot].clear()
    setSnapshots(snapshotPair(models))
    setTrace([])
    setFrameIndex(-1)
    setPlaying(false)
    setSelected(null)
    setNotice(null)
  }

  const handleSort = () => {
    let values: number[]
    try {
      values = parseIntegerList(sortInput)
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : '无法解析输入。' })
      return
    }

    models[0].clear()
    models[1].clear()
    setActiveSlot(0)
    setSelected(null)
    setPlaying(false)
    let sortedOutput: number[] = []
    const frames = [
      makeFrame(
        '准备堆排序',
        `读取 ${values.length} 个整数。先逐个插入最小二项堆，再反复提取最小值。`,
        [],
        undefined,
        sortedOutput,
      ),
    ]
    const record: HeapRecorder = (event) => {
      frames.push(
        makeFrame(
          event.title,
          event.detail,
          event.focusIds,
          { slot: 0, snapshot: event.snapshot },
          sortedOutput,
        ),
      )
    }

    for (const value of values) {
      models[0].insert(value, record)
    }
    frames.push(
      makeFrame(
        '建堆完成',
        `所有 ${values.length} 个元素已进入二项堆，开始依次提取最小值。`,
        [],
        undefined,
        sortedOutput,
      ),
    )

    while (models[0].size > 0) {
      const value = models[0].extractMin(record)
      sortedOutput = [...sortedOutput, value]
      frames.push(
        makeFrame(
          '写入有序结果',
          `提取到 ${value}，追加到排序结果。`,
          [],
          undefined,
          sortedOutput,
        ),
      )
    }

    setSnapshots(snapshotPair(models))
    setTrace(frames)
    setFrameIndex(0)
    setPlaying(frames.length > 1)
    setTab('sort')
    setNotice(null)
  }

  const selectNode = (slot: Slot, id: number) => {
    setActiveSlot(slot)
    setSelected(id < 0 ? null : { slot, id })
  }

  const goToFrame = (index: number) => {
    setPlaying(false)
    setFrameIndex(Math.max(0, Math.min(trace.length - 1, index)))
  }

  const playTrace = () => {
    if (trace.length < 2) return
    if (frameIndex >= trace.length - 1) setFrameIndex(0)
    setPlaying(true)
  }

  const finishTrace = () => {
    setPlaying(false)
    if (trace.length > 0) setFrameIndex(trace.length - 1)
  }

  const heapA = visibleHeaps[0]
  const heapB = visibleHeaps[1]
  const canMutate = atLatestFrame

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Binomial Lab 首页">
          <span className="brand-mark"><Layers size={19} /></span>
          <span>STRUCTURE<span className="brand-dot">.</span>LAB</span>
        </a>
        <div className="topbar-right">
          <span className="engine-status"><span className="status-pulse" /> SIMULATION READY</span>
        </div>
      </header>

      <section className="hero">
        <div>
          <div className="eyebrow"><span /> DATA STRUCTURES / PRIORITY QUEUE</div>
          <h1>Binomial <span>Heap</span></h1>
          <p>二项树森林与优先队列操作</p>
        </div>
        <div className="hero-stat">
          <div className="hero-stat-icon"><Activity size={18} /></div>
          <div><strong>{heapA.size + heapB.size}</strong><span>当前节点</span></div>
          <div className="hero-stat-divider" />
          <div><strong>{heapA.roots.length + heapB.roots.length}</strong><span>二项树</span></div>
        </div>
      </section>

      <nav className="mode-tabs" aria-label="演示模式">
        <button
          className={tab === 'workbench' ? 'mode-tab active' : 'mode-tab'}
          onClick={() => setTab('workbench')}
          type="button"
        >
          <GitMerge size={16} /> 操作工作台
        </button>
        <button
          className={tab === 'sort' ? 'mode-tab active' : 'mode-tab'}
          onClick={() => setTab('sort')}
          type="button"
        >
          <Sparkles size={16} /> 堆排序模拟
        </button>
      </nav>

      <main className="workspace">
        <aside className="control-panel">
          {tab === 'workbench' ? (
            <>
              <div className="panel-title-row">
                <div>
                  <span className="section-kicker">INTERACTIVE</span>
                  <h2>操作控制</h2>
                </div>
                <span className="panel-index">01 / 02</span>
              </div>

              <div className="heap-switcher" role="group" aria-label="选择当前堆">
                <button
                  type="button"
                  className={activeSlot === 0 ? 'heap-switch active' : 'heap-switch'}
                  onClick={() => { setActiveSlot(0); setSelected(null) }}
                >
                  <span className="heap-chip heap-chip-0">A</span>
                  <span>主堆</span>
                  <small>{snapshots[0].size}</small>
                </button>
                <button
                  type="button"
                  className={activeSlot === 1 ? 'heap-switch active' : 'heap-switch'}
                  onClick={() => { setActiveSlot(1); setSelected(null) }}
                >
                  <span className="heap-chip heap-chip-1">B</span>
                  <span>辅助堆</span>
                  <small>{snapshots[1].size}</small>
                </button>
              </div>

              <label className="field-label" htmlFor="key-input">键值</label>
              <div className="input-row">
                <input
                  id="key-input"
                  inputMode="numeric"
                  value={valueInput}
                  onChange={(event) => setValueInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && canMutate) handleInsert()
                  }}
                  placeholder="输入整数"
                />
                <button className="icon-button" type="button" onClick={handleInsert} disabled={!canMutate} aria-label="插入">
                  <Plus size={18} />
                </button>
              </div>
              <div className="button-pair">
                <button className="button button-secondary" type="button" onClick={handleMakeHeap} disabled={!canMutate}>
                  <Zap size={15} /> Make Heap
                </button>
                <button className="button button-primary" type="button" onClick={handleInsert} disabled={!canMutate}>
                  <Plus size={15} /> Insert
                </button>
              </div>

              <div className="control-divider" />
              <span className="section-kicker">PRIORITY QUEUE</span>
              <div className="button-pair action-pair">
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={handleFindMin}
                  disabled={!canMutate || snapshots[activeSlot].size === 0}
                >
                  <Search size={15} /> Find-Min
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={handleExtractMin}
                  disabled={!canMutate || snapshots[activeSlot].size === 0}
                >
                  <ArrowDownToLine size={15} /> Extract-Min
                </button>
              </div>

              <div className="selected-card">
                <div className="selected-heading">
                  <span className="selected-dot" />
                  <span>当前选中节点</span>
                </div>
                {selectedNode ? (
                  <div className="selected-value">
                    <strong>{selectedNode.infinitesimal ? '−∞' : selectedNode.key}</strong>
                    <span>节点 #{selected?.id} · 堆 {selected?.slot === 0 ? 'A' : 'B'}</span>
                  </div>
                ) : (
                  <p>未选择节点</p>
                )}
              </div>

              <label className="field-label" htmlFor="decrease-input">减小量</label>
              <div className="input-row">
                <input
                  id="decrease-input"
                  inputMode="numeric"
                  value={amountInput}
                  onChange={(event) => setAmountInput(event.target.value)}
                  placeholder="正整数"
                />
                <span className="input-suffix">−x</span>
              </div>
              <div className="button-pair">
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={handleDecreaseKey}
                  disabled={!canMutate || !selectedNode}
                >
                  <ArrowUpFromLine size={15} /> Decrease-Key
                </button>
                <button
                  className="button button-danger"
                  type="button"
                  onClick={handleDelete}
                  disabled={!canMutate || !selectedNode}
                >
                  <Trash2 size={15} /> Delete
                </button>
              </div>

              <div className="control-divider" />
              <div className="union-heading">
                <div>
                  <span className="section-kicker">COMBINE FORESTS</span>
                  <p>A ∪ B → A</p>
                </div>
                <button
                  className="button button-union"
                  type="button"
                  onClick={handleUnion}
                  disabled={!canMutate || snapshots[1].size === 0}
                >
                  <ArrowLeftRight size={15} /> Union
                </button>
              </div>
              <button className="text-button" type="button" onClick={handleClear} disabled={!canMutate}>
                <RotateCcw size={14} /> 清空当前堆
              </button>
            </>
          ) : (
            <>
              <div className="panel-title-row">
                <div>
                  <span className="section-kicker">SORT LAB</span>
                  <h2>堆排序模拟</h2>
                </div>
                <span className="panel-index">02 / 02</span>
              </div>
              <label className="field-label" htmlFor="sort-input">输入序列</label>
              <textarea
                id="sort-input"
                value={sortInput}
                onChange={(event) => setSortInput(event.target.value)}
                rows={4}
                placeholder="例如：8, 3, 14, 1, 9"
              />
              <div className="sort-hint">
                最多 24 个整数 · 逗号或空格分隔
              </div>
              <button className="button button-primary button-wide" type="button" onClick={handleSort} disabled={!atLatestFrame}>
                <Sparkles size={16} /> 开始排序演示
              </button>
              <div className="sort-complexity">重复插入 + 提取最小值 <strong>O(n log n)</strong></div>
            </>
          )}

          {notice && (
            <div className="notice notice-error" role="status">
              <span className="notice-mark" />
              <span>{notice.text}</span>
              <button type="button" aria-label="关闭提示" onClick={() => setNotice(null)}>×</button>
            </div>
          )}
        </aside>

        <section className="visual-area">
          <div className="visual-toolbar">
            <div>
              <span className="section-kicker">LIVE FOREST VIEW</span>
              <h2>{tab === 'sort' ? '排序过程' : '二项堆森林'}</h2>
            </div>
            <div className="visual-legend">
              <span><i className="legend-dot legend-root" />根节点</span>
              <span><i className="legend-dot legend-focus" />当前步骤</span>
              <span><i className="legend-dot legend-selected" />已选节点</span>
            </div>
          </div>

          {tab === 'workbench' ? (
            <div className="heap-grid">
              <ForestView
                title="主堆"
                slot={0}
                snapshot={heapA}
                active={activeSlot === 0}
                selectedId={selected?.slot === 0 ? selected.id : null}
                focusIds={focusIds}
                selectable={canMutate}
                onSelect={selectNode}
              />
              <ForestView
                title="辅助堆"
                slot={1}
                snapshot={heapB}
                active={activeSlot === 1}
                selectedId={selected?.slot === 1 ? selected.id : null}
                focusIds={focusIds}
                selectable={canMutate}
                onSelect={selectNode}
              />
            </div>
          ) : (
            <div className="sort-visual-grid">
              <ForestView
                title="排序工作堆"
                slot={0}
                snapshot={heapA}
                active
                selectedId={null}
                focusIds={focusIds}
                selectable={false}
                onSelect={selectNode}
              />
              <section className="output-card">
                <div className="output-card-head">
                  <div>
                    <span className="section-kicker">EXTRACTED IN ORDER</span>
                    <h2>排序结果</h2>
                  </div>
                  <span className="output-count">{activeFrame?.sortedOutput.length ?? 0} / {heapA.size + (activeFrame?.sortedOutput.length ?? 0)}</span>
                </div>
                {activeFrame?.sortedOutput.length ? (
                  <div className="sorted-values">
                    {activeFrame.sortedOutput.map((value, index) => (
                      <span className="sorted-chip" key={`${index}-${value}`}>
                        <small>{String(index + 1).padStart(2, '0')}</small>{value}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="output-empty">
                    <span className="output-brackets">[ ]</span>
                    <p>提取最小值后，结果会依次出现在这里</p>
                  </div>
                )}
                <div className="output-summary">
                  <span><i className="legend-dot legend-focus" />从小到大</span>
                  <strong>
                    {activeFrame?.sortedOutput.length && heapA.size === 0
                      ? 'SORT COMPLETE'
                      : 'WAITING FOR EXTRACT'}
                  </strong>
                </div>
              </section>
            </div>
          )}

          <section className="timeline-panel">
            <div className="timeline-top">
              <div className="timeline-label">
                <span className="timeline-icon"><Activity size={15} /></span>
                <div>
                  <span className="section-kicker">OPERATION TRACE</span>
                  <h3>{activeFrame?.title ?? '操作轨迹'}</h3>
                </div>
              </div>
              <span className="frame-counter">
                {trace.length > 0 && frameIndex >= 0 ? `${String(frameIndex + 1).padStart(2, '0')} / ${String(trace.length).padStart(2, '0')}` : 'READY'}
              </span>
            </div>
            <p className="timeline-detail">{activeFrame?.detail}</p>
            <div className="timeline-controls">
              <div className="playback-buttons">
                <button type="button" className="round-button" onClick={() => goToFrame(0)} disabled={trace.length === 0} aria-label="回到开始">
                  <RotateCcw size={15} />
                </button>
                <button type="button" className="round-button" onClick={() => goToFrame(frameIndex - 1)} disabled={trace.length === 0 || frameIndex <= 0} aria-label="上一步">
                  <ChevronLeft size={17} />
                </button>
                <button
                  type="button"
                  className="play-button"
                  onClick={() => {
                    if (playing) setPlaying(false)
                    else playTrace()
                  }}
                  disabled={trace.length < 2}
                  aria-label={playing ? '暂停' : '播放'}
                >
                  {playing ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
                </button>
                <button type="button" className="round-button" onClick={() => goToFrame(frameIndex + 1)} disabled={trace.length === 0 || frameIndex >= trace.length - 1} aria-label="下一步">
                  <ChevronRight size={17} />
                </button>
                <button type="button" className="round-button" onClick={finishTrace} disabled={trace.length === 0 || atLatestFrame} aria-label="跳到最后">
                  <ArrowUpFromLine size={15} />
                </button>
              </div>
              <input
                className="timeline-range"
                type="range"
                min={0}
                max={Math.max(0, trace.length - 1)}
                value={Math.max(0, frameIndex)}
                onChange={(event) => goToFrame(Number(event.target.value))}
                disabled={trace.length < 2}
                aria-label="操作步骤进度"
              />
              <label className="speed-control">
                <span>速度</span>
                <select value={speed} onChange={(event) => setSpeed(Number(event.target.value))}>
                  <option value={600}>慢</option>
                  <option value={320}>正常</option>
                  <option value={160}>快</option>
                </select>
              </label>
            </div>
          </section>

        </section>
      </main>
    </div>
  )
}

export default App
