# 二项堆可视化演示

基于 React、TypeScript、Vite 和 SVG 的交互式二项堆演示。网页代码独立实现用于可视化的二项堆模型；原有 C++ 实现文件保持不变。

## 运行

```powershell
npm install
npm run dev
```

开发服务器启动后，在浏览器打开 Vite 输出的本地地址。

## 演示内容

- 工作台：Make Heap、Find-Min、Union、Insert、Extract-Min、Decrease-Key、Delete。
- 两个堆 A/B：可分别操作，并将 B 合并到 A。
- 点击森林中的节点可选择 Decrease-Key 或 Delete 的目标；减小量为正整数。
- 操作后自动播放轨迹；可暂停、单步控制和调整速度。
- 堆排序：输入最多 24 个整数，逐个插入最小二项堆，再反复提取最小值，展示升序结果。

网页模型是独立的 TypeScript 演示实现，并非通过 WebAssembly 调用 `binomial_heap.hpp`。这样在不修改现有 C++ 文件的前提下，可以记录每一步的森林状态并播放动画。

## 检查

```powershell
npm run lint
npm run build
```
