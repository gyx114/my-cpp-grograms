#ifndef GYX_BINOMIAL_HEAP_HPP
#define GYX_BINOMIAL_HEAP_HPP

#include "binomial_tree.hpp"
#include "D:\my_projects\cpp_program\数据结构与算法\tests\my_stl\list.hpp"
#include "D:\my_projects\cpp_program\数据结构与算法\tests\my_stl\utility.hpp"

namespace gyx
{
    template <typename T, typename Cmp = less<>>
    class binomial_heap // 小根二项堆,cmp用于比较节点
    {
    public:
        using node_type = tree_node<T, Cmp>;

    private:
        list<node_type *> ptrees; // 二项树们，必须按照层级升序排序
        size_t n;                 // 整个二项堆共有多少节点

        typename list<node_type *>::iterator extract_min_impl(list<node_type *> &ptrees) // 从树的list中找一个根最小的树，返回这个树对应的迭代器
        {
            if (ptrees.empty())
            {
                return ptrees.end();
            }
            typename list<node_type *>::iterator ret = ptrees.begin();
            typename list<node_type *>::iterator it = ptrees.begin();
            it++;
            Cmp cmp{};
            for (; it != ptrees.end(); it++)
            {
                if (cmp(*(*it), *(*ret)))
                {
                    ret = it;
                }
            }
            return ret;
        }

    public:
        binomial_heap() : ptrees(), n(0) {}  // 空堆
        binomial_heap(const T &v) : ptrees() // 一个节点的堆
        {
            ptrees.push_back(new node_type(v));
            n = 1;
        }
        binomial_heap(list<node_type *> &&lst, size_t n_) : ptrees(move(lst)), n(n_) // 用列表构造，传入总结点数
        {
            for (auto proot : ptrees)
            {
                proot->father = nullptr;
            }
        }
        binomial_heap(const binomial_heap &) = delete;
        binomial_heap(binomial_heap &&other) noexcept : ptrees(move(other.ptrees)), n(other.n)
        {
            other.n = 0;
        }

        ~binomial_heap()
        {
            for (auto proot : ptrees)
            {
                del_tree(proot);
            }
        }

        binomial_heap &operator=(const binomial_heap &) = delete;
        binomial_heap &operator=(binomial_heap &&other) noexcept
        {
            if (this != &other)
            {
                ptrees.swap(other.ptrees);
                swap(n, other.n);
            }
            return *this;
        }

        node_type *find_min() // 从二项堆中找出最小节点
        {
            if (ptrees.empty())
            {
                return nullptr;
            }
            node_type *pmin_node = nullptr;
            Cmp cmp;
            for (node_type *pt : ptrees)
            {
                if (!pmin_node || cmp(*pt, *pmin_node))
                {
                    pmin_node = pt;
                }
            }
            return pmin_node;
        }

        binomial_heap union_heap(binomial_heap &&h1, binomial_heap &&h2) // 合并两个堆，返回新堆
        {
            binomial_heap ret;
            while (!h1.ptrees.empty() || !h2.ptrees.empty()) // 归并处理
            {
                node_type *selected = nullptr;
                if (!h1.ptrees.empty() && !h2.ptrees.empty())
                {
                    if (h1.ptrees.front()->level <= h2.ptrees.front()->level)
                    {
                        selected = h1.ptrees.front();
                        h1.ptrees.pop_front();
                    }
                    else
                    {
                        selected = h2.ptrees.front();
                        h2.ptrees.pop_front();
                    }
                }
                else if (!h1.ptrees.empty() && h2.ptrees.empty())
                {
                    selected = h1.ptrees.front();
                    h1.ptrees.pop_front();
                }
                else
                {
                    selected = h2.ptrees.front();
                    h2.ptrees.pop_front();
                }

                // ret中插入被选中的树
                auto it = ret.ptrees.begin();
                while (true)
                {
                    if (it == ret.ptrees.end() || (*it)->level > selected->level)
                    {
                        ret.ptrees.insert(it, selected);
                        ret.n += 1ULL << (selected->level);
                        break; // 循环出口，在合适的位置插入
                    }
                    else if ((*it)->level < selected->level)
                    {
                        it++;
                    }
                    else
                    { // 遇到了level相同的树，需要合并成更大的
                        auto tmp = *it;
                        it = ret.ptrees.erase(it);
                        ret.n -= (1ULL << (tmp->level));
                        node_type *new_node = new node_type(tmp, selected);
                        selected = new_node;
                    }
                }
            }
            h1.n = 0;
            h2.n = 0;
            return ret;
        }

        void push(const T &v)
        { // 插入一个元素，相当于union一个单节点堆
            binomial_heap tmp(v);
            operator=(union_heap(move(*this), move(tmp)));
        }

        typename list<node_type *>::iterator extract_min() // 从堆中找一个根最小的树，返回这个树对应的迭代器
        {
            return extract_min_impl(ptrees);
        }

        node_type *decrease_key(node_type *pnode, const T &x, bool to_infinitesimal = false /*是否变成无穷小*/) // 把某个key减小x，返回这个新key位于哪里
        {
            if (to_infinitesimal)
            {
                pnode->is_infinitesimal = true;
            }
            else
            {
                pnode->val -= x;
            }
            // 然后维护小根性
            node_type *cur = pnode;
            Cmp cmp{};
            while (cur->father && cmp(*cur, *(cur->father)))
            { // 向上
                swap(cur->val, cur->father->val);
                swap(cur->is_infinitesimal, cur->father->is_infinitesimal); // 可能出现无穷小，需要传递无穷小状态
                cur = cur->father;
            }
            while (!cur->sons.empty())
            {
                auto it_min = extract_min_impl(cur->sons);
                if (cmp(*(*it_min), *cur))
                {
                    swap((*it_min)->val, cur->val);
                    cur = *it_min;
                }
                else
                {
                    break;
                }
            }
            return cur;
        }

        void delete_node(node_type *pnode) // 从堆中摘除一个节点
        {
            // 把这个节点变成无穷小，自然就变成了某个树的根，然后拆分这棵树，union一下即可
            node_type *rt = decrease_key(pnode, T{}, true); // 移到根
            ptrees.erase(rt);                               // 从堆中摘除这棵树
            n -= (1ULL << rt->level);                       // 维护节点数
            binomial_heap sub_heap(move(rt->sons), (1ULL << rt->level) - 1);
            delete rt;
            operator=(union_heap(move(*this), move(sub_heap))); // 合并后赋值回来
        }

        size_t size() const noexcept { return n; }

        bool empty() const noexcept { return !n; }

        T peek() { return (*extract_min())->val; }

        T pop()
        {
            node_type *pnode = *extract_min();
            T ret = pnode->val;
            delete_node(pnode);
            return ret;
        }
    };

} // namespace gyx

#endif
